"use client";

import { useEffect, useMemo, useState } from "react";

import { CandlestickSvg } from "@/components/academy/candlestick-svg";
import { ChartDiagramSvg } from "@/components/academy/chart-diagram-svg";
import { LAB_CATEGORIES, LAB_EXERCISES, type LabCategory, type LabExercise } from "@/lib/academy/lab-data";
import type { AcademyState } from "@/types";

export function LearningLab({
  state,
  initialExerciseId,
  onRecordQuiz,
  onAskTutor,
}: {
  state: AcademyState;
  initialExerciseId?: string;
  onRecordQuiz: (payload: {
    scope: "lab";
    targetId: string;
    title: string;
    score: number;
    total: number;
    weakAreas?: string[];
  }) => Promise<void>;
  onAskTutor: (labTitle: string, prompt: string) => void;
}) {
  const initialExercise = initialExerciseId
    ? LAB_EXERCISES.find((e) => e.id === initialExerciseId)
    : undefined;

  const [category, setCategory] = useState<LabCategory | "all">(initialExercise?.category ?? "all");
  const [selectedId, setSelectedId] = useState<string>(initialExercise?.id ?? LAB_EXERCISES[0].id);
  const [choiceIdx, setChoiceIdx] = useState<number | null>(null);
  const [numericInput, setNumericInput] = useState<string>("");
  const [selectedRules, setSelectedRules] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<{ passed: boolean; feedback: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!initialExerciseId) return;
    const found = LAB_EXERCISES.find((e) => e.id === initialExerciseId);
    if (found) {
      setCategory("all");
      setSelectedId(found.id);
      setChoiceIdx(null);
      setNumericInput("");
      setSelectedRules([]);
      setEvaluation(null);
      setShowHint(false);
    }
  }, [initialExerciseId]);

  const filtered = useMemo(
    () => (category === "all" ? LAB_EXERCISES : LAB_EXERCISES.filter((e) => e.category === category)),
    [category],
  );

  const active: LabExercise = useMemo(
    () => filtered.find((e) => e.id === selectedId) ?? filtered[0] ?? LAB_EXERCISES[0],
    [filtered, selectedId],
  );

  const attemptHistory = useMemo(() => {
    const map = new Map<string, { passed: boolean; attempts: number }>();
    for (const att of state.labAttempts) {
      const prev = map.get(att.targetId);
      const passed = att.score >= att.total;
      map.set(att.targetId, {
        passed: (prev?.passed ?? false) || passed,
        attempts: (prev?.attempts ?? 0) + 1,
      });
    }
    return map;
  }, [state.labAttempts]);

  function selectExercise(id: string) {
    setSelectedId(id);
    setChoiceIdx(null);
    setNumericInput("");
    setSelectedRules([]);
    setEvaluation(null);
    setShowHint(false);
  }

  function selectCategory(cat: LabCategory | "all") {
    setCategory(cat);
    const list = cat === "all" ? LAB_EXERCISES : LAB_EXERCISES.filter((e) => e.category === cat);
    if (list.length > 0 && !list.some((e) => e.id === selectedId)) {
      selectExercise(list[0].id);
    }
  }

  function toggleRule(item: string) {
    setSelectedRules((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  }

  function canSubmit(): boolean {
    if (active.kind === "choice") return choiceIdx !== null;
    if (active.kind === "numeric") return numericInput.trim() !== "" && Number.isFinite(Number(numericInput));
    return selectedRules.length > 0;
  }

  async function submitEvaluation() {
    let passed = false;
    let feedback = "";

    if (active.kind === "choice") {
      passed = choiceIdx === active.correctIndex;
      feedback = passed ? active.correctReasoning : active.mistakeExplanation;
    } else if (active.kind === "numeric" && active.numericTarget) {
      const entered = Number(numericInput);
      const diff = Math.abs(entered - active.numericTarget.expected);
      passed = Number.isFinite(entered) && diff <= active.numericTarget.tolerance;
      feedback = passed
        ? `Exact match (${active.numericTarget.expected} ${active.numericTarget.unit}). ${active.correctReasoning}`
        : `You entered ${entered} ${active.numericTarget.unit}; target is ${active.numericTarget.expected} ${active.numericTarget.unit} (±${active.numericTarget.tolerance}). ${active.mistakeExplanation}`;
    } else if (active.kind === "rule-builder" && active.ruleBuilderChoices) {
      const req = new Set(active.ruleBuilderChoices.requiredItems);
      const sel = new Set(selectedRules);
      passed = req.size === sel.size && [...req].every((r) => sel.has(r));
      feedback = passed ? active.correctReasoning : active.mistakeExplanation;
    }

    setEvaluation({ passed, feedback });
    setSaving(true);
    try {
      await onRecordQuiz({
        scope: "lab",
        targetId: active.id,
        title: `${active.categoryLabel}: ${active.title}`,
        score: passed ? 1 : 0,
        total: 1,
        weakAreas: passed ? [] : [active.categoryLabel],
      });
    } finally {
      setSaving(false);
    }
  }

  const completedCount = LAB_EXERCISES.filter((ex) => attemptHistory.get(ex.id)?.passed).length;

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Applied Practice Drills · 8 Analytical Domains</p>
          <h1>Practical Learning Lab</h1>
          <p className="academy-subtitle">
            Diagnose sample candlestick formations, chart structures, position sizing calculations, and rulebooks with instant analytical feedback.
          </p>
        </div>
        <div className="academy-meta-summary tabular-nums">
          <span>Labs Passed: <strong>{completedCount}</strong> / {LAB_EXERCISES.length}</span>
        </div>
      </header>

      <div className="academy-filter-bar" role="tablist" aria-label="Practice lab category">
        {LAB_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={category === cat.id}
            className={`academy-tab-btn ${category === cat.id ? "is-active" : ""}`}
            onClick={() => selectCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="academy-split-grid">
        <aside className="academy-list-rail" aria-label="Lab exercises">
          <span className="academy-section-label">Scenarios ({filtered.length})</span>
          {filtered.map((ex, idx) => {
            const hist = attemptHistory.get(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                className={`academy-list-item ${active.id === ex.id ? "is-selected" : ""}`}
                onClick={() => selectExercise(ex.id)}
              >
                <span className="academy-list-meta tabular-nums">
                  {String(idx + 1).padStart(2, "0")} · {ex.difficulty}
                  {hist?.passed ? " · Passed" : hist ? ` · ${hist.attempts} try` : ""}
                </span>
                <strong>{ex.title}</strong>
              </button>
            );
          })}
        </aside>

        <article className="academy-detail-col">
          <div className="academy-card">
            <div className="academy-card-head">
              <div>
                <span className="academy-meta-line">
                  {active.categoryLabel} · {active.difficulty} · {active.scenarioLabel}
                </span>
                <h2>{active.title}</h2>
              </div>
              <button
                type="button"
                className="academy-btn-ghost"
                onClick={() =>
                  onAskTutor(
                    active.title,
                    `Walk me through how to think clearly about this lab exercise: "${active.title}". Prompt: ${active.prompt}`,
                  )
                }
              >
                Ask AI Tutor
              </button>
            </div>

            {active.bars && (
              <CandlestickSvg
                bars={active.bars}
                height={220}
                title={active.scenarioLabel}
                sampleBadge="Educational Sample"
              />
            )}

            {active.diagramType && (
              <ChartDiagramSvg
                type={active.diagramType}
                caption={active.diagramCaption}
              />
            )}

            <section className="academy-subblock">
              <span className="academy-section-label">Exercise Brief</span>
              <p className="academy-prose">{active.prompt}</p>
            </section>

            {active.kind === "choice" && active.options && (
              <fieldset className="academy-quiz-item">
                <legend>Select the most disciplined analytical response</legend>
                <div className="academy-options">
                  {active.options.map((opt, idx) => {
                    const selected = choiceIdx === idx;
                    const isCorrect = idx === active.correctIndex;
                    const cls = evaluation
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
                          name={`lab-${active.id}`}
                          checked={selected}
                          disabled={evaluation !== null}
                          onChange={() => setChoiceIdx(idx)}
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {active.kind === "numeric" && active.numericTarget && (
              <div className="academy-subblock">
                <label className="academy-field" htmlFor={`lab-num-${active.id}`}>
                  <span>Your Calculated Answer ({active.numericTarget.unit})</span>
                  <input
                    id={`lab-num-${active.id}`}
                    type="number"
                    step="any"
                    disabled={evaluation !== null}
                    placeholder={`Enter value in ${active.numericTarget.unit}`}
                    value={numericInput}
                    onChange={(e) => setNumericInput(e.target.value)}
                  />
                </label>
                <div className="academy-inline-actions">
                  <button
                    type="button"
                    className="academy-text-action"
                    onClick={() => setShowHint((h) => !h)}
                  >
                    {showHint ? "Hide formula hint" : "Show formula hint"}
                  </button>
                </div>
                {showHint && (
                  <div className="academy-formula-box">
                    <code>{active.numericTarget.hintFormula}</code>
                  </div>
                )}
              </div>
            )}

            {active.kind === "rule-builder" && active.ruleBuilderChoices && (
              <fieldset className="academy-quiz-item">
                <legend>Select every valid rule that belongs in an objective trading plan</legend>
                <div className="academy-options">
                  {active.ruleBuilderChoices.items.map((item) => {
                    const checked = selectedRules.includes(item);
                    const required = active.ruleBuilderChoices?.requiredItems.includes(item) ?? false;
                    const cls = evaluation
                      ? required
                        ? "is-correct"
                        : checked
                          ? "is-wrong"
                          : ""
                      : checked
                        ? "is-selected"
                        : "";
                    return (
                      <label key={item} className={`academy-option ${cls}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={evaluation !== null}
                          onChange={() => toggleRule(item)}
                        />
                        <span>{item}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {evaluation && (
              <div className={`academy-callout ${evaluation.passed ? "is-pass" : "is-fail"}`} role="status">
                <strong>{evaluation.passed ? "Correct Analysis" : "Review Reasoning"}</strong>
                <p>{evaluation.feedback}</p>
                {!evaluation.passed && (
                  <p className="academy-prose-muted">
                    <strong>Principle:</strong> {active.correctReasoning}
                  </p>
                )}
              </div>
            )}

            <div className="academy-inline-actions">
              {evaluation === null ? (
                <button
                  type="button"
                  className="academy-btn-primary"
                  disabled={saving || !canSubmit()}
                  onClick={() => void submitEvaluation()}
                >
                  {saving ? "Recording…" : "Check Answer"}
                </button>
              ) : (
                <button
                  type="button"
                  className="academy-btn-ghost"
                  onClick={() => selectExercise(active.id)}
                >
                  Retry Exercise
                </button>
              )}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
