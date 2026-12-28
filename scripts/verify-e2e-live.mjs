/**
 * Live End-to-End Verification Script against http://localhost:3000 + PostgreSQL.
 * Verifies every critical Launch Plan acceptance criterion end-to-end.
 */
import assert from "node:assert/strict";

const BASE = "http://localhost:3000";

function extractCookie(res) {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return null;
  const match = setCookie.match(/buraq_session=([^;]+)/);
  return match ? `buraq_session=${match[1]}` : null;
}

async function run() {
  console.log("1. Checking public routes (/, /demo-test, /login, /signup, /api/health)...");
  for (const route of ["/", "/demo-test", "/login", "/signup", "/api/health"]) {
    const res = await fetch(`${BASE}${route}`);
    assert.equal(res.status, 200, `Expected 200 on ${route}, got ${res.status}`);
  }

  console.log("2. Verifying Admin login & RBAC...");
  const adminLogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: "admin@buraqacademy.pk",
      password: "ChangeMe!2026",
    }),
  });
  assert.equal(adminLogin.status, 200, "Admin login should succeed");
  const adminCookie = extractCookie(adminLogin);
  assert.ok(adminCookie, "Admin session cookie should be set");

  console.log("3. Verifying Student signup, duplicate-phone block, and unapproved portal gating...");
  const rand = Math.floor(1000000 + Math.random() * 8999999);
  const testPhone = `0312${rand}`;
  const testEmail = `e2e.${rand}@buraq.test`;
  const testPassword = "StudentPass!2026";

  const signup1 = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "E2E Verification Student",
      phone: testPhone,
      email: testEmail,
      password: testPassword,
      courseSlug: "etea-pst-complete-test-series",
    }),
  });
  assert.equal(signup1.status, 201, "Student signup should return 201");
  const studentCookie1 = extractCookie(signup1);
  assert.ok(studentCookie1, "Student session cookie should be set");

  // Duplicate phone with +92 format must be blocked
  const dupSignup = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "Duplicate Phone",
      phone: `+92${testPhone.slice(1)}`,
      email: `dup.${rand}@buraq.test`,
      password: testPassword,
    }),
  });
  assert.equal(dupSignup.status, 409, "Duplicate phone number must be blocked (409)");

  // Unapproved student cannot access paid student exams API or admin API
  const unapprovedExams = await fetch(`${BASE}/api/student/exams`, {
    headers: { Cookie: studentCookie1 },
  });
  assert.equal(unapprovedExams.status, 403, "Unapproved student must be blocked from paid exams");

  const studentAdminProbe = await fetch(`${BASE}/api/admin/payments`, {
    headers: { Cookie: studentCookie1 },
  });
  assert.equal(studentAdminProbe.status, 403, "Student must be refused admin panel APIs");

  console.log("4. Verifying private receipt upload & Admin approval queue...");
  const pngBytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);
  const form = new FormData();
  form.append("file", new Blob([pngBytes], { type: "image/png" }), "receipt.png");
  form.append("transactionRef", `TID-${rand}`);

  const uploadRes = await fetch(`${BASE}/api/payments/upload`, {
    method: "POST",
    headers: { Cookie: studentCookie1 },
    body: form,
  });
  assert.equal(uploadRes.status, 201, "Valid PNG receipt upload should succeed");
  const { paymentId } = await uploadRes.json();
  assert.ok(paymentId, "paymentId should be returned");

  // Admin inspects queue & approves
  const queueRes = await fetch(`${BASE}/api/admin/payments?status=PENDING_APPROVAL`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(queueRes.status, 200);
  const queueData = await queueRes.json();
  const foundPayment = queueData.payments.find((p) => p.id === paymentId);
  assert.ok(foundPayment, "Uploaded payment must appear in Admin queue");

  const uploadId = foundPayment.paymentUploads[0]?.id;
  assert.ok(uploadId, "Receipt upload metadata must exist");

  // Private receipt accessible to Admin, refused to Student
  const adminReceiptView = await fetch(
    `${BASE}/api/admin/payments/receipts/${uploadId}`,
    { headers: { Cookie: adminCookie } }
  );
  assert.equal(adminReceiptView.status, 200, "Admin must be able to view private receipt");

  const studentReceiptView = await fetch(
    `${BASE}/api/admin/payments/receipts/${uploadId}`,
    { headers: { Cookie: studentCookie1 } }
  );
  assert.equal(studentReceiptView.status, 403, "Student must be refused private receipt endpoint");

  // Approve payment
  const approveRes = await fetch(
    `${BASE}/api/admin/payments/${paymentId}/decision`,
    {
      method: "POST",
      headers: {
        Cookie: adminCookie,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ decision: "APPROVE" }),
    }
  );
  assert.equal(approveRes.status, 200, "Admin payment approval should succeed");
  const approveData = await approveRes.json();
  assert.match(approveData.receiptNumber, /^BA-\d{4}-\d{5}$/, "Official receipt number should be issued");

  console.log("5. Verifying Single Active Session enforcement (second login revokes first)...");
  const secondLogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: testPhone, password: testPassword }),
  });
  assert.equal(secondLogin.status, 200, "Second login should succeed");
  const studentCookie2 = extractCookie(secondLogin);
  assert.ok(studentCookie2);

  const oldSessionCheck = await fetch(`${BASE}/api/auth/session`, {
    headers: { Cookie: studentCookie1 },
  });
  assert.equal(oldSessionCheck.status, 401, "Old session must be revoked immediately on new login");

  const newSessionCheck = await fetch(`${BASE}/api/auth/session`, {
    headers: { Cookie: studentCookie2 },
  });
  assert.equal(newSessionCheck.status, 200, "New session must be valid");

  console.log("6. Verifying Question Bank -> Exam Builder -> Live CBT (no answer leakage, autosave, idempotent double-submit)...");
  const subjRes = await fetch(`${BASE}/api/admin/subjects`, {
    headers: { Cookie: adminCookie },
  });
  const subjData = await subjRes.json();
  const pedSubj = subjData.subjects.find((s) => s.code === "PED") || subjData.subjects[0];
  assert.ok(pedSubj, "Seeded subject must exist");

  const createQRes = await fetch(`${BASE}/api/admin/questions`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      subjectId: pedSubj.id,
      stemText: `E2E Test Question ${rand}: Which assessment is ongoing?`,
      textDirection: "LTR",
      languageCode: "en",
      difficulty: "EASY",
      explanation: "Formative assessment is ongoing.",
      options: [
        { optionLabel: "A", optionText: "Summative", isCorrect: false },
        { optionLabel: "B", optionText: "Formative", isCorrect: true },
        { optionLabel: "C", optionText: "Final", isCorrect: false },
        { optionLabel: "D", optionText: "Annual", isCorrect: false },
      ],
    }),
  });
  assert.equal(createQRes.status, 201, "Admin question creation should succeed");
  const { question } = await createQRes.json();

  const approveQRes = await fetch(`${BASE}/api/admin/questions/${question.id}/review`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "APPROVE" }),
  });
  assert.equal(approveQRes.status, 200, "Admin question approval should succeed");

  const createExamRes = await fetch(`${BASE}/api/admin/exams`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      title: `E2E Verification CBT ${rand}`,
      examType: "DAILY_QUIZ",
      durationMinutes: 10,
      defaultMarksPerQuestion: 1,
      negativeMarksPerWrong: 0,
      maxAttempts: 1,
      floorAtZero: true,
      shuffleQuestions: true,
      shuffleOptions: true,
      questionIds: [question.id],
    }),
  });
  assert.equal(createExamRes.status, 201, "Admin exam creation should succeed");
  const { exam } = await createExamRes.json();

  const publishExamRes = await fetch(`${BASE}/api/admin/exams/${exam.id}/status`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "PUBLISH" }),
  });
  assert.equal(publishExamRes.status, 200, "Admin exam publish should succeed");

  // Student starts CBT
  const startRes = await fetch(`${BASE}/api/student/exams/${exam.id}/start`, {
    method: "POST",
    headers: { Cookie: studentCookie2 },
  });
  assert.equal(startRes.status, 201, "Active student should start exam");
  const { attemptId } = await startRes.json();

  // Fetch Q0 — verify NO answer key or explanation is sent to browser
  const qFetchRes = await fetch(
    `${BASE}/api/student/attempts/${attemptId}/question?index=0`,
    { headers: { Cookie: studentCookie2 } }
  );
  assert.equal(qFetchRes.status, 200);
  const qPayload = await qFetchRes.json();
  assert.equal("isCorrect" in qPayload.question.options[0], false, "isCorrect MUST NEVER leak to browser");
  assert.equal("explanation" in qPayload.question, false, "explanation MUST NEVER leak before review");

  // Autosave answer
  const saveRes = await fetch(`${BASE}/api/student/attempts/${attemptId}/answer`, {
    method: "POST",
    headers: { Cookie: studentCookie2, "Content-Type": "application/json" },
    body: JSON.stringify({
      examQuestionId: qPayload.question.examQuestionId,
      selectedOptionId: qPayload.question.options[0].id,
      isMarkedForReview: false,
      clientSeq: 1,
    }),
  });
  assert.equal(saveRes.status, 200, "Autosave must succeed");

  // Double-submit idempotency
  const sub1 = await fetch(`${BASE}/api/student/attempts/${attemptId}/submit`, {
    method: "POST",
    headers: { Cookie: studentCookie2 },
  });
  const sub2 = await fetch(`${BASE}/api/student/attempts/${attemptId}/submit`, {
    method: "POST",
    headers: { Cookie: studentCookie2 },
  });
  assert.equal(sub1.status, 200);
  assert.equal(sub2.status, 200);
  const sub2Data = await sub2.json();
  assert.equal(sub2Data.alreadySubmitted, true, "Double submit must be idempotent");

  // Admin publishes results & review
  const pubRes = await fetch(`${BASE}/api/admin/exams/${exam.id}/status`, {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "RELEASE_REVIEW" }),
  });
  assert.equal(pubRes.status, 200);

  const resultRes = await fetch(`${BASE}/api/student/attempts/${attemptId}/result`, {
    headers: { Cookie: studentCookie2 },
  });
  assert.equal(resultRes.status, 200);
  const resultData = await resultRes.json();
  assert.equal(resultData.published, true);
  assert.equal(resultData.reviewReleased, true);

  console.log("7. Verifying Admin Monitoring, Audit Logs & Resources APIs...");
  const monRes = await fetch(`${BASE}/api/admin/monitoring`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(monRes.status, 200);

  const auditRes = await fetch(`${BASE}/api/admin/audit-logs`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(auditRes.status, 200);
  const auditData = await auditRes.json();
  assert.ok(auditData.logs.length > 0, "Audit logs must record sensitive actions");

  const resApi = await fetch(`${BASE}/api/admin/resources`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(resApi.status, 200);

  console.log("\nALL LIVE END-TO-END CHECKS PASSED 100%!");
}

run().catch((err) => {
  console.error("E2E VERIFICATION FAILED:", err);
  process.exit(1);
});
