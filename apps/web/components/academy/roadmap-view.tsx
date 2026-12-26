"use client";

import { useEffect, useMemo, useState } from "react";

import { ChartDiagramSvg } from "@/components/academy/chart-diagram-svg";
import { ROADMAP_LEVELS, findRoadmapTopic } from "@/lib/academy/roadmap-data";
import type { AcademyState } from "@/types";

export function RoadmapView({
  state,
  initialTopicId,
  onToggleTopic,
  onRecordQuiz,
  onAskTutor,
}: {
  state: AcademyState;
  initialTopicId?: string;
  onToggleTopic: (topicId: string, topicTitle: string, completed: boolean) => Promise<void>;
  onRecordQuiz: (payload: {
    scope: "roadmap";
    targetId: string;
    title: string;
    score: number;
    total: number;
    weakAreas?: string[];
  }) => Promise<void>;
  onAskTutor: (topicTitle: string, prompt: string) => void;
}) {
  const initialLookup = initialTopicId ? findRoadmapTopic(initialTopicId) : null;
  const [selectedLevelId, setSelectedLevelId] = useState<string>(initialLookup?.level.id || ROADMAP_LEVELS[0].id);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialLookup?.topic.id || ROADMAP_LEVELS[0].topics[0].id);
  const [revealedPractice, setRevealedPractice] = useState<Record<number, boolean>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!initialTopicId) return;
    const found = findRoadmapTopic(initialTopicId);
    if (found) {
      setSelectedLevelId(found.level.id);
      setSelectedTopicId(found.topic.id);
      setRevealedPractice({});
      setQuizAnswers({});
      setQuizSubmitted(false);
    }
  }, [initialTopicId]);

  const activeLevel = useMemo(
    () => ROADMAP_LEVELS.find((l) => l.id === selectedLevelId) ?? ROADMAP_LEVELS[0],
    [selectedLevelId],
  );

  const activeTopic = useMemo(
    () => activeLevel.topics.find((t) => t.id === selectedTopicId) ?? activeLevel.topics[0],
    [activeLevel, selectedTopicId],
  );

  const isCompleted = state.completedTopics.includes(activeTopic.id);
  const savedScore = state.topicQuizScores[activeTopic.id];

  function selectLevel(levelId: string) {
    const lvl = ROADMAP_LEVELS.find((l) => l.id === levelId);
    if (!lvl) return;
    setSelectedLevelId(lvl.id);
    setSelectedTopicId(lvl.topics[0].id);
    setRevealedPractice({});
    setQuizAnswers({});
    setQuizSubmitted(false);
  }

  function selectTopic(topicId: string) {
    setSelectedTopicId(topicId);
    setRevealedPractice({});
    setQuizAnswers({});
    setQuizSubmitted(false);
  }

  async function toggleDone() {
    setSaving(true);
    try {
      await onToggleTopic(activeTopic.id, activeTopic.title, !isCompleted);
    } finally {
      setSaving(false);
    }
  }

  async function submitKnowledgeTest() {
    const total = activeTopic.knowledgeTest.length;
    let score = 0;
    const weakAreas: string[] = [];
    activeTopic.knowledgeTest.forEach((q, idx) => {
      if (quizAnswers[idx] === q.correctIndex) score += 1;
      else weakAreas.push(activeTopic.title);
    });
    setQuizSubmitted(true);
    setSaving(true);
    try {
      await onRecordQuiz({
        scope: "roadmap",
        targetId: activeTopic.id,
        title: `Level ${activeLevel.number}: ${activeTopic.title}`,
        score,
        total,
        weakAreas: [...new Set(weakAreas)],
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Progressive Forex Curriculum · Levels 1 – 10</p>
          <h1>Learning Roadmap</h1>
          <p className="academy-subtitle">
            Each topic combines plain-language intuition, technical depth, visual diagrams, common mistakes, and graded checks.
          </p>
        </div>
        <div className="academy-meta-summary tabular-nums">
          <span>Completed: <strong>{state.completedTopics.length}</strong> / {ROADMAP_LEVELS.reduce((a, l) => a + l.topics.length, 0)}</span>
        </div>
      </header>

      <div className="academy-level-strip" role="tablist" aria-label="Curriculum levels">
        {ROADMAP_LEVELS.map((lvl) => {
          const done = lvl.topics.filter((t) => state.completedTopics.includes(t.id)).length;
          const pct = Math.round((done / lvl.topics.length) * 100);
          return (
            <button
              key={lvl.id}
              type="button"
              role="tab"
              aria-selected={activeLevel.id === lvl.id}
              className={`academy-level-chip ${activeLevel.id === lvl.id ? "is-active" : ""}`}
              onClick={() => selectLevel(lvl.id)}
            >
              <span className="academy-level-num tabular-nums">L{lvl.number} · {done}/{lvl.topics.length}</span>
              <strong>{lvl.title}</strong>
              <div className="academy-progress-track">
                <div className="academy-progress-fill" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="academy-split-grid">
        <aside className="academy-list-rail" aria-label={`Level ${activeLevel.number} topics`}>
          <div className="academy-rail-head">
            <span className="academy-section-label">Level {activeLevel.number} Topics</span>
            <p className="academy-prose-muted">{activeLevel.summary}</p>
          </div>
          {activeLevel.topics.map((topic, idx) => {
            const done = state.completedTopics.includes(topic.id);
            const qScore = state.topicQuizScores[topic.id];
            return (
              <button
                key={topic.id}
                type="button"
                className={`academy-list-item ${activeTopic.id === topic.id ? "is-selected" : ""}`}
                onClick={() => selectTopic(topic.id)}
              >
                <span className="academy-list-meta tabular-nums">
                  {String(idx + 1).padStart(2, "0")} · {done ? "Completed" : "Pending"}
                  {qScore ? ` · ${qScore.bestScore}/${qScore.total}` : ""}
                </span>
                <strong>{topic.title}</strong>
              </button>
            );
          })}
        </aside>

        <article className="academy-detail-col">
          <div className="academy-card">
            <div className="academy-card-head">
              <div>
                <span className="academy-meta-line">
                  Level {activeLevel.number} · {activeLevel.title} · {isCompleted ? "Completed" : "In Progress"}
                </span>
                <h2>{activeTopic.title}</h2>
              </div>
              <div className="academy-inline-actions">
                <button
                  type="button"
                  className="academy-btn-ghost"
                  onClick={() =>
                    onAskTutor(
                      activeTopic.title,
                      `Teach me "${activeTopic.title}" (Level ${activeLevel.number}) using concrete Forex examples and test my understanding.`,
                    )
                  }
                >
                  Ask AI Tutor
                </button>
                <button
                  type="button"
                  disabled={saving}
                  className={isCompleted ? "academy-btn-ghost" : "academy-btn-primary"}
                  onClick={() => void toggleDone()}
                >
                  {isCompleted ? "Completed ✓ (Reopen)" : "Mark Topic Complete"}
                </button>
              </div>
            </div>

            <div className="academy-topic-blocks">
              <section className="academy-subblock">
                <span className="academy-section-label">1. Simple Explanation</span>
                <p className="academy-prose">{activeTopic.simpleExplanation}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">2. Detailed Explanation</span>
                <p className="academy-prose">{activeTopic.detailedExplanation}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">3. Practical Forex Example</span>
                <p className="academy-prose">{activeTopic.practicalExample}</p>
              </section>

              {activeTopic.diagramType !== "none" && (
                <section className="academy-subblock">
                  <span className="academy-section-label">4. Chart Illustration</span>
                  <ChartDiagramSvg type={activeTopic.diagramType} caption={activeTopic.diagramCaption} />
                </section>
              )}

              <div className="academy-two-col-meta">
                <section className="academy-subblock">
                  <span className="academy-section-label">5. Important Terminology</span>
                  <ul className="academy-kv-list">
                    {activeTopic.terminology.map((item) => (
                      <li key={item.term}>
                        <strong>{item.term}</strong>
                        <span>{item.definition}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="academy-subblock">
                  <span className="academy-section-label">6. Common Mistakes</span>
                  <ul className="academy-bullet-list">
                    {activeTopic.commonMistakes.map((mistake) => (
                      <li key={mistake}>{mistake}</li>
                    ))}
                  </ul>
                </section>
              </div>

              <section className="academy-subblock">
                <span className="academy-section-label">7. Practice Questions</span>
                <div className="academy-stack">
                  {activeTopic.practiceQuestions.map((pq, idx) => (
                    <div key={pq.prompt} className="academy-practice-box">
                      <p><strong>Q{idx + 1}:</strong> {pq.prompt}</p>
                      <button
                        type="button"
                        className="academy-text-action"
                        onClick={() => setRevealedPractice((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                      >
                        {revealedPractice[idx] ? "Hide model reasoning" : "Reveal model reasoning"}
                      </button>
                      {revealedPractice[idx] && <p className="academy-answer-guide">{pq.answerGuide}</p>}
                    </div>
                  ))}
                </div>
              </section>

              <section className="academy-subblock">
                <div className="academy-card-head">
                  <div>
                    <span className="academy-section-label">8. Knowledge Test</span>
                    <h3>Verify Understanding</h3>
                  </div>
                  {savedScore && (
                    <span className="academy-meta-line tabular-nums">
                      Best Score: {savedScore.bestScore}/{savedScore.total}
                    </span>
                  )}
                </div>

                <div className="academy-quiz-list">
                  {activeTopic.knowledgeTest.map((q, qIdx) => (
                    <fieldset key={q.prompt} className="academy-quiz-item">
                      <legend>{qIdx + 1}. {q.prompt}</legend>
                      <div className="academy-options">
                        {q.options.map((opt, oIdx) => {
                          const selected = quizAnswers[qIdx] === oIdx;
                          const isCorrect = oIdx === q.correctIndex;
                          const cls = quizSubmitted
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
                                name={`${activeTopic.id}-q-${qIdx}`}
                                checked={selected}
                                disabled={quizSubmitted}
                                onChange={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                      {quizSubmitted && <p className="academy-explanation">{q.explanation}</p>}
                    </fieldset>
                  ))}
                </div>

                <div className="academy-inline-actions">
                  {!quizSubmitted ? (
                    <button
                      type="button"
                      className="academy-btn-primary"
                      disabled={saving || Object.keys(quizAnswers).length < activeTopic.knowledgeTest.length}
                      onClick={() => void submitKnowledgeTest()}
                    >
                      Submit Knowledge Test
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="academy-btn-ghost"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                    >
                      Retake Test
                    </button>
                  )}
                </div>
              </section>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
