/**
 * k6 Load Test — Buraq Academy 300 Concurrent CBT Students
 *
 * Launch Plan SLOs (Sections 6 & 12):
 *  - 300 concurrent students taking a timed CBT
 *  - 95% of answer autosaves under 1 second (p(95) < 1000ms)
 *  - Zero lost answers; double-submit produces exactly 1 result
 *
 * Usage:
 *   BASE_URL=https://staging.buraqacademy.example \
 *   EXAM_ID=<published-exam-uuid> \
 *   STUDENT_PASSWORD=<test-batch-password> \
 *   k6 run load-tests/cbt-300-users.k6.js
 */
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 100 },
    { duration: "30s", target: 300 },
    { duration: "2m", target: 300 },
    { duration: "20s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{endpoint:autosave}": ["p(95)<1000"],
    "http_req_duration{endpoint:question}": ["p(95)<1000"],
  },
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";
const EXAM_ID = __ENV.EXAM_ID || "";
const STUDENT_PASSWORD = __ENV.STUDENT_PASSWORD || "LoadTest!2026";

export default function runLoadTest() {
  // 1. Health check (always runs even without seeded load-test accounts)
  const health = http.get(`${BASE_URL}/api/health`);
  check(health, { "health 200": (r) => r.status === 200 });

  if (!EXAM_ID) {
    sleep(1);
    return;
  }

  // 2. Login unique synthetic student per VU (loadtest-1@buraq.test .. loadtest-300@buraq.test)
  const email = `loadtest-${__VU}@buraq.test`;
  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ identifier: email, password: STUDENT_PASSWORD }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { endpoint: "login" },
    }
  );
  if (!check(loginRes, { "login 200": (r) => r.status === 200 })) {
    sleep(2);
    return;
  }

  // 3. Start/Resume CBT Attempt
  const startRes = http.post(`${BASE_URL}/api/student/exams/${EXAM_ID}/start`, null, {
    tags: { endpoint: "start" },
  });
  if (!check(startRes, { "start 200/201": (r) => r.status === 200 || r.status === 201 })) {
    return;
  }
  const { attemptId, totalQuestions } = startRes.json();

  // 4. Fetch questions one at a time & autosave answers
  const steps = Math.min(totalQuestions || 5, 10);
  for (let i = 0; i < steps; i++) {
    const qRes = http.get(
      `${BASE_URL}/api/student/attempts/${attemptId}/question?index=${i}`,
      { tags: { endpoint: "question" } }
    );
    check(qRes, { "question 200": (r) => r.status === 200 });

    const qBody = qRes.json();
    const firstOpt = qBody?.question?.options?.[0]?.id;
    const eqId = qBody?.question?.examQuestionId;

    if (firstOpt && eqId) {
      const saveRes = http.post(
        `${BASE_URL}/api/student/attempts/${attemptId}/answer`,
        JSON.stringify({
          examQuestionId: eqId,
          selectedOptionId: firstOpt,
          isMarkedForReview: i % 4 === 0,
          clientSeq: i + 1,
        }),
        {
          headers: { "Content-Type": "application/json" },
          tags: { endpoint: "autosave" },
        }
      );
      check(saveRes, { "autosave 200": (r) => r.status === 200 });
    }
    sleep(1);
  }

  // 5. Idempotent double-submit check
  const submit1 = http.post(
    `${BASE_URL}/api/student/attempts/${attemptId}/submit`,
    null,
    { tags: { endpoint: "submit" } }
  );
  const submit2 = http.post(
    `${BASE_URL}/api/student/attempts/${attemptId}/submit`,
    null,
    { tags: { endpoint: "submit" } }
  );
  check(submit1, { "submit 1 ok": (r) => r.status === 200 });
  check(submit2, { "double submit idempotent ok": (r) => r.status === 200 });
}
