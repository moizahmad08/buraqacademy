import { describe, expect, it } from "vitest";
import {
  calculateMeritScore,
  DEMO_MERIT_FORMULA,
} from "@/lib/merit-calculator";

describe("Phase 6 — Versioned Merit Calculator", () => {
  it("calculates weighted merit aggregate accurately to 2 decimals", () => {
    const res = calculateMeritScore(DEMO_MERIT_FORMULA, [
      { key: "test_score", obtained: 80, total: 100 }, // 80% * 50 = 40.00
      { key: "academic_ssc_hssc", obtained: 1760, total: 2200 }, // 80% * 20 = 16.00
      { key: "academic_bachelor", obtained: 750, total: 1000 }, // 75% * 20 = 15.00
      { key: "academic_bed", obtained: 850, total: 1000 }, // 85% * 10 = 8.50
    ]);

    expect(res.totalMeritScore).toBe(79.5);
    expect(res.breakdown).toHaveLength(4);
    expect(res.breakdown[0]?.weightedContribution).toBe(40);
    expect(res.breakdown[1]?.weightedContribution).toBe(16);
    expect(res.breakdown[2]?.weightedContribution).toBe(15);
    expect(res.breakdown[3]?.weightedContribution).toBe(8.5);
  });

  it("clamps obtained marks safely between 0 and total marks", () => {
    const res = calculateMeritScore(DEMO_MERIT_FORMULA, [
      { key: "test_score", obtained: 150, total: 100 }, // clamped to 100% -> 50
      { key: "academic_ssc_hssc", obtained: -20, total: 2200 }, // clamped to 0% -> 0
      { key: "academic_bachelor", obtained: 500, total: 0 }, // zero total -> 0
      { key: "academic_bed", obtained: 0, total: 1000 }, // 0% -> 0
    ]);

    expect(res.totalMeritScore).toBe(50);
  });

  it("includes formula version, source, effective date, and non-affiliation disclaimer", () => {
    expect(DEMO_MERIT_FORMULA.versionLabel).toBeTruthy();
    expect(DEMO_MERIT_FORMULA.sourceName).toBeTruthy();
    expect(DEMO_MERIT_FORMULA.effectiveDate).toBeTruthy();
    expect(DEMO_MERIT_FORMULA.disclaimerText.toLowerCase()).toContain(
      "not affiliated"
    );
  });
});
