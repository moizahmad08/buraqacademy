import { describe, expect, it } from "vitest";
import {
  evaluateLoginAnomalies,
  extractApproxLocation,
  generateTemporaryPassword,
} from "@/lib/login-anomaly";
import { adminStudentActionSchema } from "@/lib/student-admin-validation";

describe("Phase 3 — Login Anomaly Detection", () => {
  const baseTime = new Date("2026-12-28T12:00:00.000Z");

  it("does not flag normal single-device logins", () => {
    const recent = [
      {
        outcome: "SUCCESS",
        deviceType: "MOBILE",
        ipAddress: "103.10.1.1",
        approxLocation: "Peshawar, PK",
        createdAt: new Date(baseTime.getTime() - 15 * 60 * 1000),
      },
    ];

    const res = evaluateLoginAnomalies(recent, {
      outcome: "SUCCESS",
      deviceType: "MOBILE",
      ipAddress: "103.10.1.1",
      approxLocation: "Peshawar, PK",
      createdAt: baseTime,
    });

    expect(res.flagged).toBe(false);
    expect(res.reasons).toHaveLength(0);
  });

  it("flags conflicting logins attempted during an active exam", () => {
    const res = evaluateLoginAnomalies([], {
      outcome: "BLOCKED_ACTIVE_EXAM",
      deviceType: "DESKTOP",
      ipAddress: "103.10.2.2",
      approxLocation: "Mardan, PK",
      createdAt: baseTime,
    });

    expect(res.flagged).toBe(true);
    expect(res.summary).toContain("exam is running");
  });

  it("flags rapid session switching across multiple IPs/devices in 30 minutes", () => {
    const recent = [
      {
        outcome: "SUCCESS",
        deviceType: "MOBILE",
        ipAddress: "103.10.1.1",
        approxLocation: null,
        createdAt: new Date(baseTime.getTime() - 20 * 60 * 1000),
      },
      {
        outcome: "SUCCESS",
        deviceType: "DESKTOP",
        ipAddress: "103.10.2.2",
        approxLocation: null,
        createdAt: new Date(baseTime.getTime() - 12 * 60 * 1000),
      },
      {
        outcome: "SUCCESS",
        deviceType: "MOBILE",
        ipAddress: "103.10.1.1",
        approxLocation: null,
        createdAt: new Date(baseTime.getTime() - 5 * 60 * 1000),
      },
    ];

    const res = evaluateLoginAnomalies(recent, {
      outcome: "SUCCESS",
      deviceType: "DESKTOP",
      ipAddress: "103.10.2.2",
      approxLocation: null,
      createdAt: baseTime,
    });

    expect(res.flagged).toBe(true);
    expect(res.summary).toContain("session switches");
  });

  it("flags logins from different approximate locations within 2 hours", () => {
    const recent = [
      {
        outcome: "SUCCESS",
        deviceType: "MOBILE",
        ipAddress: "103.10.1.1",
        approxLocation: "Peshawar, PK",
        createdAt: new Date(baseTime.getTime() - 30 * 60 * 1000),
      },
    ];

    const res = evaluateLoginAnomalies(recent, {
      outcome: "SUCCESS",
      deviceType: "MOBILE",
      ipAddress: "103.20.5.9",
      approxLocation: "Karachi, PK",
      createdAt: baseTime,
    });

    expect(res.flagged).toBe(true);
    expect(res.summary).toContain("Peshawar, PK");
    expect(res.summary).toContain("Karachi, PK");
  });

  it("extracts approximate location from proxy headers cleanly", () => {
    const headers = new Headers({
      "cf-ipcity": "Peshawar",
      "cf-ipcountry": "PK",
    });
    expect(extractApproxLocation(headers)).toBe("Peshawar, PK");
    expect(extractApproxLocation(new Headers())).toBeNull();
  });

  it("generates strong one-time temporary passwords", () => {
    const p1 = generateTemporaryPassword();
    const p2 = generateTemporaryPassword();
    expect(p1.length).toBeGreaterThanOrEqual(12);
    expect(p1).not.toBe(p2);
  });
});

describe("Phase 3 — Admin Student Action Validation", () => {
  it("requires audit reasons for sensitive actions", () => {
    expect(
      adminStudentActionSchema.safeParse({ action: "END_SESSIONS" }).success
    ).toBe(true);
    expect(
      adminStudentActionSchema.safeParse({ action: "CLEAR_EXAM_LOCK" }).success
    ).toBe(true);
    expect(
      adminStudentActionSchema.safeParse({ action: "SUSPEND" }).success
    ).toBe(false);
    expect(
      adminStudentActionSchema.safeParse({ action: "RESET_PASSWORD", reason: "" })
        .success
    ).toBe(false);
    expect(
      adminStudentActionSchema.safeParse({
        action: "SUSPEND",
        reason: "Confirmed account sharing across multiple devices.",
      }).success
    ).toBe(true);
  });
});
