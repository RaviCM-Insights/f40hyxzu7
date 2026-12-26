"use client";

import { useEffect, useMemo, useState } from "react";

import { MATH_CALCULATORS, type MathCalculatorDef } from "@/lib/academy/math-calculators";

export function MathWorkspace({
  initialCalculatorId,
  onAskTutor,
}: {
  initialCalculatorId?: string;
  onAskTutor?: (topicTitle: string, prompt: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(initialCalculatorId || MATH_CALCULATORS[0].id);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [inputState, setInputState] = useState<Record<string, Record<string, string>>>({});

  useEffect(() => {
    if (initialCalculatorId && MATH_CALCULATORS.some((c) => c.id === initialCalculatorId)) {
      setCategoryFilter("all");
      setSelectedId(initialCalculatorId);
    }
  }, [initialCalculatorId]);

  const activeCalc: MathCalculatorDef = useMemo(
    () => MATH_CALCULATORS.find((c) => c.id === selectedId) ?? MATH_CALCULATORS[0],
    [selectedId],
  );

  const numericInputs = useMemo(() => {
    const raw = inputState[activeCalc.id] ?? {};
    const parsed: Record<string, number> = {};
    for (const def of activeCalc.inputs) {
      const str = raw[def.key];
      const n = str !== undefined && str.trim() !== "" ? Number(str) : def.defaultValue;
      parsed[def.key] = Number.isFinite(n) ? n : def.defaultValue;
    }
    return parsed;
  }, [activeCalc, inputState]);

  const result = useMemo(() => activeCalc.compute(numericInputs), [activeCalc, numericInputs]);

  const filteredCalculators = useMemo(
    () =>
      categoryFilter === "all"
        ? MATH_CALCULATORS
        : MATH_CALCULATORS.filter((c) => c.category === categoryFilter),
    [categoryFilter],
  );

  function updateField(key: string, val: string) {
    setInputState((prev) => ({
      ...prev,
      [activeCalc.id]: {
        ...(prev[activeCalc.id] ?? {}),
        [key]: val,
      },
    }));
  }

  function resetFields() {
    setInputState((prev) => {
      const copy = { ...prev };
      delete copy[activeCalc.id];
      return copy;
    });
  }

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Quantitative Trading Engine · 15 Interactive Calculators</p>
          <h1>Mathematical Trading Lab</h1>
          <p className="academy-subtitle">
            Every formula shows exact variables, worked examples, step-by-step arithmetic, and broker/cost assumptions—no black-box numbers.
          </p>
        </div>
        <div className="academy-filter-bar" role="tablist" aria-label="Calculator category">
          {["all", "Sizing & Costs", "Performance & Edge", "Growth & Ruin"].map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={categoryFilter === cat}
              className={`academy-tab-btn ${categoryFilter === cat ? "is-active" : ""}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat === "all" ? "All (15)" : cat}
            </button>
          ))}
        </div>
      </header>

      <div className="academy-split-grid">
        <aside className="academy-list-rail" aria-label="Calculator list">
          {filteredCalculators.map((calc, index) => (
            <button
              key={calc.id}
              type="button"
              className={`academy-list-item ${activeCalc.id === calc.id ? "is-selected" : ""}`}
              onClick={() => setSelectedId(calc.id)}
            >
              <span className="academy-list-meta">{String(index + 1).padStart(2, "0")} · {calc.category}</span>
              <strong>{calc.name}</strong>
            </button>
          ))}
        </aside>

        <div className="academy-detail-col">
          <article className="academy-card">
            <div className="academy-card-head">
              <div>
                <span className="academy-meta-line">{activeCalc.category}</span>
                <h2>{activeCalc.name}</h2>
              </div>
              {onAskTutor && (
                <button
                  type="button"
                  className="academy-btn-ghost"
                  onClick={() =>
                    onAskTutor(
                      activeCalc.name,
                      `Explain how to apply ${activeCalc.name} in real Forex risk planning and what mistakes students make with this formula.`,
                    )
                  }
                >
                  Ask AI Tutor
                </button>
              )}
            </div>

            <div className="academy-formula-box">
              <span className="academy-section-label">Formula</span>
              <code>{activeCalc.formulaDisplay}</code>
            </div>

            <div className="academy-two-col-meta">
              <div>
                <span className="academy-section-label">Variables</span>
                <ul className="academy-kv-list">
                  {activeCalc.variables.map((variable) => (
                    <li key={variable.symbol}>
                      <strong>{variable.symbol}</strong>
                      <span>{variable.meaning}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="academy-section-label">Worked Example</span>
                <p className="academy-prose">{activeCalc.workedExample}</p>
              </div>
            </div>
          </article>

          <div className="academy-calc-grid">
            <section className="academy-card">
              <div className="academy-card-head">
                <h3>Interactive Inputs</h3>
                <button type="button" className="academy-text-action" onClick={resetFields}>
                  Reset defaults
                </button>
              </div>
              <div className="academy-form-stack">
                {activeCalc.inputs.map((inp) => {
                  const val = inputState[activeCalc.id]?.[inp.key] ?? String(inp.defaultValue);
                  return (
                    <label key={inp.key} className="academy-field">
                      <span>
                        {inp.label}
                        {inp.unit ? <small className="academy-unit"> ({inp.unit})</small> : null}
                      </span>
                      <input
                        type="number"
                        step={inp.step || "any"}
                        min={inp.min}
                        max={inp.max}
                        value={val}
                        onChange={(e) => updateField(inp.key, e.target.value)}
                      />
                    </label>
                  );
                })}
              </div>
            </section>

            <section className="academy-card academy-result-card" aria-live="polite">
              <span className="academy-section-label">{result.primaryLabel}</span>
              <div className="academy-big-metric tabular-nums">{result.primaryValue}</div>

              {result.secondaryMetrics && result.secondaryMetrics.length > 0 && (
                <div className="academy-stat-row">
                  {result.secondaryMetrics.map((m) => (
                    <div key={m.label} className="academy-stat-cell">
                      <span>{m.label}</span>
                      <strong className="tabular-nums">{m.value}</strong>
                    </div>
                  ))}
                </div>
              )}

              <div className="academy-steps-box">
                <span className="academy-section-label">Step-by-Step Calculation</span>
                <ol>
                  {result.steps.map((step) => (
                    <li key={step} className="tabular-nums">{step}</li>
                  ))}
                </ol>
              </div>

              <div className="academy-callout">
                <strong>Interpretation</strong>
                <p>{result.interpretation}</p>
              </div>

              <p className="academy-disclaimer-note">{result.assumptionNote}</p>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
