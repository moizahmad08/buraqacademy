"use client";

import { useState, useMemo } from "react";
import { AlertTriangle, Calculator } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  calculateMeritScore,
  type MeritFormulaSpec,
} from "@/lib/merit-calculator";

interface MeritCalculatorClientProps {
  formula: MeritFormulaSpec;
}

export function MeritCalculatorClient({ formula }: MeritCalculatorClientProps) {
  const [values, setValues] = useState<
    Record<string, { obtained: string; total: string }>
  >(() =>
    Object.fromEntries(
      formula.components.map((c) => [
        c.key,
        { obtained: "", total: String(c.defaultMaxMarks) },
      ])
    )
  );

  const result = useMemo(() => {
    const inputs = formula.components.map((c) => ({
      key: c.key,
      obtained: Number(values[c.key]?.obtained || 0),
      total: Number(values[c.key]?.total || 0),
    }));
    return calculateMeritScore(formula, inputs);
  }, [formula, values]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant={formula.isDemoPlaceholder ? "gold" : "blue"}>
              {formula.versionLabel}
            </Badge>
            <Badge variant="neutral">Effective: {formula.effectiveDate}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#1D4ED8]" />
            <CardTitle className="text-2xl">{formula.title}</CardTitle>
          </div>
          <CardDescription>Source: {formula.sourceName}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FEFCE8] p-4 text-xs leading-relaxed text-[#854D0E]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formula.disclaimerText}</span>
          </div>

          <div className="space-y-4">
            {formula.components.map((comp) => (
              <div
                key={comp.key}
                className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-5">
                  <p className="text-sm font-bold text-[#0B1F3A]">
                    {comp.label}
                  </p>
                  <p className="text-xs text-[#475569]">
                    Weight: {comp.weightPercent}%
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:col-span-7">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      Obtained Marks
                    </label>
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      placeholder="0"
                      value={values[comp.key]?.obtained ?? ""}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [comp.key]: {
                            obtained: e.target.value,
                            total:
                              prev[comp.key]?.total ??
                              String(comp.defaultMaxMarks),
                          },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#475569]">
                      Total Marks
                    </label>
                    <Input
                      type="number"
                      min={1}
                      step="1"
                      value={values[comp.key]?.total ?? ""}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [comp.key]: {
                            obtained: prev[comp.key]?.obtained ?? "",
                            total: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#0B1F3A] p-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FDE047]">
              Estimated Merit Aggregate
            </p>
            <p className="mt-1 text-4xl font-extrabold tabular-nums">
              {result.totalMeritScore.toFixed(2)}{" "}
              <span className="text-lg font-normal text-[#CBD5E1]">/ 100</span>
            </p>
            <div className="mt-4 grid gap-2 border-t border-white/15 pt-4 text-xs sm:grid-cols-3">
              {result.breakdown.map((b) => (
                <div key={b.key}>
                  <p className="text-[#CBD5E1]">{b.label}</p>
                  <p className="font-bold text-white tabular-nums">
                    +{b.weightedContribution.toFixed(2)} ({b.percentage.toFixed(1)}
                    %)
                  </p>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
