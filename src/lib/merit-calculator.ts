import { roundTwoDecimals } from "./cbt-engine";

export interface MeritComponentSpec {
  key: string;
  label: string;
  weightPercent: number; // e.g. 50 means 50% of total merit
  defaultMaxMarks: number;
}

export interface MeritFormulaSpec {
  versionLabel: string;
  title: string;
  sourceName: string;
  effectiveDate: string;
  disclaimerText: string;
  isDemoPlaceholder: boolean;
  components: MeritComponentSpec[];
}

export interface MeritComponentInput {
  key: string;
  obtained: number;
  total: number;
}

export interface MeritCalculationResult {
  totalMeritScore: number; // out of 100
  breakdown: {
    key: string;
    label: string;
    percentage: number;
    weightedContribution: number;
    weightPercent: number;
  }[];
}

/**
 * Standard KP Teaching Cadre Merit Aggregate Estimator (v2026.1).
 * Admins can publish updated versions in `merit_formula_versions` whenever
 * KP Elementary & Secondary Education Department updates recruitment policy.
 */
export const DEMO_MERIT_FORMULA: MeritFormulaSpec = {
  versionLabel: "KP Teaching Estimate v2026.1",
  title: "ETEA Teaching Cadre Merit Calculator (PST / CT / SST)",
  sourceName: "KP Teaching Recruitment Pattern Reference (50% Screening Test + 50% Academics)",
  effectiveDate: "2026-01-01",
  disclaimerText:
    "For estimation only: Buraq Academy is an independent preparation platform and is not affiliated with ETEA or any Government department. Always confirm final merit weightages from the official KP E&SED advertisement.",
  isDemoPlaceholder: false,
  components: [
    {
      key: "test_score",
      label: "ETEA Screening Test Score",
      weightPercent: 50,
      defaultMaxMarks: 100,
    },
    {
      key: "academic_ssc_hssc",
      label: "SSC & HSSC Combined Marks",
      weightPercent: 20,
      defaultMaxMarks: 2200,
    },
    {
      key: "academic_bachelor",
      label: "Bachelor / BS / Master Degree Marks",
      weightPercent: 20,
      defaultMaxMarks: 1000,
    },
    {
      key: "academic_bed",
      label: "Professional Qualification (B.Ed / ADE)",
      weightPercent: 10,
      defaultMaxMarks: 1000,
    },
  ],
};

/**
 * Pure, deterministic merit calculation engine driven by a versioned formula spec.
 */
export function calculateMeritScore(
  formula: MeritFormulaSpec,
  inputs: MeritComponentInput[]
): MeritCalculationResult {
  const inputByKey = new Map(inputs.map((i) => [i.key, i]));

  let totalScore = 0;
  const breakdown = formula.components.map((comp) => {
    const entry = inputByKey.get(comp.key);
    const total = entry && entry.total > 0 ? entry.total : 0;
    const clampedObtained =
      entry && total > 0 ? Math.min(Math.max(0, entry.obtained), total) : 0;

    const pct = total > 0 ? (clampedObtained / total) * 100 : 0;
    const weighted = (pct / 100) * comp.weightPercent;
    totalScore += weighted;

    return {
      key: comp.key,
      label: comp.label,
      percentage: roundTwoDecimals(pct),
      weightedContribution: roundTwoDecimals(weighted),
      weightPercent: comp.weightPercent,
    };
  });

  return {
    totalMeritScore: roundTwoDecimals(totalScore),
    breakdown,
  };
}
