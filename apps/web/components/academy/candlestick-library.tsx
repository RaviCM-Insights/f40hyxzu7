"use client";

import { useEffect, useMemo, useState } from "react";

import { CandlestickSvg } from "@/components/academy/candlestick-svg";
import { CANDLESTICK_PATTERNS, type CandlestickPattern } from "@/lib/academy/candlesticks-data";
import type { AcademyState } from "@/types";

export function CandlestickLibrary({
  state,
  initialPatternId,
  onToggleCandlestick,
  onRecordQuiz,
  onAskTutor,
}: {
  state: AcademyState;
  initialPatternId?: string;
  onToggleCandlestick: (patternId: string, patternTitle: string, mastered: boolean) => Promise<void>;
  onRecordQuiz: (payload: {
    scope: "candlestick";
    targetId: string;
    title: string;
    score: number;
    total: number;
    weakAreas?: string[];
  }) => Promise<void>;
  onAskTutor: (patternTitle: string, prompt: string) => void;
}) {
  const [category, setCategory] = useState<"all" | "single" | "double" | "triple">("all");
  const [selectedId, setSelectedId] = useState(initialPatternId || CANDLESTICK_PATTERNS[0].id);
  const [exerciseAnswer, setExerciseAnswer] = useState<number | null>(null);
  const [exerciseSubmitted, setExerciseSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!initialPatternId) return;
    const found = CANDLESTICK_PATTERNS.find((p) => p.id === initialPatternId);
    if (found) {
      setSelectedId(found.id);
      setExerciseAnswer(null);
      setExerciseSubmitted(false);
    }
  }, [initialPatternId]);

  const filtered = useMemo(
    () => (category === "all" ? CANDLESTICK_PATTERNS : CANDLESTICK_PATTERNS.filter((p) => p.category === category)),
    [category],
  );

  const active: CandlestickPattern = useMemo(
    () => CANDLESTICK_PATTERNS.find((p) => p.id === selectedId) ?? CANDLESTICK_PATTERNS[0],
    [selectedId],
  );

  const isMastered = state.masteredCandlesticks.includes(active.id);

  function choosePattern(id: string) {
    setSelectedId(id);
    setExerciseAnswer(null);
    setExerciseSubmitted(false);
  }

  async function submitPractice() {
    if (exerciseAnswer === null) return;
    const correct = exerciseAnswer === active.practiceExercise.correctIndex ? 1 : 0;
    setExerciseSubmitted(true);
    setSaving(true);
    try {
      await onRecordQuiz({
        scope: "candlestick",
        targetId: active.id,
        title: `Candlestick: ${active.name}`,
        score: correct,
        total: 1,
        weakAreas: correct === 0 ? [active.name] : [],
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Interactive Candlestick Reference · 19 Formations</p>
          <h1>Candlestick Library</h1>
          <p className="academy-subtitle">
            Master anatomy, context, confirmation, stop placement, and failure conditions. Patterns express probabilities—never certainties.
          </p>
        </div>
        <div className="academy-filter-bar" role="tablist" aria-label="Candlestick family">
          {[
            { id: "all", label: "All (19)" },
            { id: "single", label: "Single (7)" },
            { id: "double", label: "Double (6)" },
            { id: "triple", label: "Triple (6)" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={category === tab.id}
              className={`academy-tab-btn ${category === tab.id ? "is-active" : ""}`}
              onClick={() => setCategory(tab.id as typeof category)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="academy-split-grid">
        <aside className="academy-list-rail" aria-label="Candlestick pattern list">
          {filtered.map((pattern) => {
            const mastered = state.masteredCandlesticks.includes(pattern.id);
            return (
              <button
                key={pattern.id}
                type="button"
                className={`academy-list-item ${active.id === pattern.id ? "is-selected" : ""}`}
                onClick={() => choosePattern(pattern.id)}
              >
                <span className="academy-list-meta">
                  {pattern.category.toUpperCase()} · {pattern.bias.toUpperCase()} {mastered ? "· Mastered" : ""}
                </span>
                <strong>{pattern.name}</strong>
              </button>
            );
          })}
        </aside>

        <article className="academy-detail-col">
          <div className="academy-card">
            <div className="academy-card-head">
              <div>
                <span className={`academy-bias-label bias-${active.bias}`}>
                  {active.category.toUpperCase()} · {active.bias.toUpperCase()} · {active.signalType}
                </span>
                <h2>{active.name}</h2>
              </div>
              <div className="academy-inline-actions">
                <button
                  type="button"
                  className="academy-btn-ghost"
                  onClick={() =>
                    onAskTutor(
                      active.name,
                      `Explain the ${active.name} pattern in depth, especially when it fails and how confirmation changes risk-to-reward.`,
                    )
                  }
                >
                  Ask AI Tutor
                </button>
                <button
                  type="button"
                  disabled={saving}
                  className={isMastered ? "academy-btn-ghost" : "academy-btn-primary"}
                  onClick={() => void onToggleCandlestick(active.id, active.name, !isMastered)}
                >
                  {isMastered ? "Mastered ✓" : "Mark Pattern Mastered"}
                </button>
              </div>
            </div>

            <div className="academy-two-col-charts">
              <CandlestickSvg
                bars={active.anatomyCandles}
                height={220}
                title={`1. ${active.name} Anatomy`}
                sampleBadge="Structure"
              />
              <CandlestickSvg
                bars={active.chartExampleCandles}
                height={220}
                title={`11. ${active.chartExampleTitle}`}
                sampleBadge="Sample Chart"
              />
            </div>
            <p className="academy-disclaimer-note">{active.chartExampleNote} Educational illustration only; never implies guaranteed future direction.</p>

            <div className="academy-pattern-grid">
              <section className="academy-subblock">
                <span className="academy-section-label">2. Pattern Structure</span>
                <p className="academy-prose">{active.structure}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">3. Bias &amp; Classification</span>
                <p className="academy-prose">
                  Classification: <strong>{active.bias.toUpperCase()}</strong> ({active.signalType}). Requires structural location and follow-through before carrying weight.
                </p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">4. Candle Formation Explanation</span>
                <p className="academy-prose">{active.formation}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">5. Market Context</span>
                <p className="academy-prose">{active.marketContext}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">6. Confirmation Requirements</span>
                <p className="academy-prose">{active.confirmation}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">7. Entry &amp; Exit Concepts</span>
                <p className="academy-prose">{active.entryExitConcepts}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">8. Stop-Loss Placement Principles</span>
                <p className="academy-prose">{active.stopLossPrinciple}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">9. Failure Conditions</span>
                <p className="academy-prose">{active.failureConditions}</p>
              </section>
            </div>

            <section className="academy-subblock">
              <span className="academy-section-label">10. Common Identification Mistakes</span>
              <ul className="academy-bullet-list">
                {active.commonMistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </section>

            <section className="academy-subblock">
              <span className="academy-section-label">12. Practice Recognition Exercise</span>
              <CandlestickSvg
                bars={active.practiceExercise.bars}
                height={190}
                title="Inspect Sequence & Answer Below"
                sampleBadge="Exercise"
              />
              <p className="academy-prose">{active.practiceExercise.prompt}</p>
              <div className="academy-options">
                {active.practiceExercise.options.map((opt, idx) => {
                  const selected = exerciseAnswer === idx;
                  const isCorrect = idx === active.practiceExercise.correctIndex;
                  const cls = exerciseSubmitted
                    ? isCorrect
                      ? "is-correct"
                      : selected
                        ? "is-wrong"
                        : ""
                    : selected
                      ? "is-selected"
                      : "";
                  return (
                    <label key={opt} className={`academy-option ${cls}`}>
                      <input
                        type="radio"
                        name={`cs-ex-${active.id}`}
                        checked={selected}
                        disabled={exerciseSubmitted}
                        onChange={() => setExerciseAnswer(idx)}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
              {exerciseSubmitted && <p className="academy-explanation">{active.practiceExercise.explanation}</p>}
              <div className="academy-inline-actions">
                {!exerciseSubmitted ? (
                  <button
                    type="button"
                    className="academy-btn-primary"
                    disabled={saving || exerciseAnswer === null}
                    onClick={() => void submitPractice()}
                  >
                    Evaluate Recognition
                  </button>
                ) : (
                  <button
                    type="button"
                    className="academy-btn-ghost"
                    onClick={() => {
                      setExerciseAnswer(null);
                      setExerciseSubmitted(false);
                    }}
                  >
                    Try Again
                  </button>
                )}
              </div>
            </section>
          </div>
        </article>
      </div>
    </section>
  );
}
