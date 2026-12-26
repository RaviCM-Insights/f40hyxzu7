"use client";

import { useEffect, useMemo, useState } from "react";

import { ChartDiagramSvg } from "@/components/academy/chart-diagram-svg";
import { TRADING_BOOKS } from "@/lib/academy/books-data";
import type { AcademyState } from "@/types";

export function BooksLibrary({
  state,
  initialBookId,
  initialChapterId,
  onToggleChapter,
  onRecordQuiz,
  onAskTutor,
}: {
  state: AcademyState;
  initialBookId?: string;
  initialChapterId?: string;
  onToggleChapter: (chapterId: string, chapterTitle: string, completed: boolean) => Promise<void>;
  onRecordQuiz: (payload: {
    scope: "book";
    targetId: string;
    title: string;
    score: number;
    total: number;
    weakAreas?: string[];
  }) => Promise<void>;
  onAskTutor: (bookTitle: string, prompt: string) => void;
}) {
  const [selectedBookId, setSelectedBookId] = useState(initialBookId || TRADING_BOOKS[0].id);
  const [selectedChapterId, setSelectedChapterId] = useState(initialChapterId || TRADING_BOOKS[0].chapters[0].id);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!initialBookId) return;
    const book = TRADING_BOOKS.find((b) => b.id === initialBookId);
    if (book) {
      setSelectedBookId(book.id);
      const ch = initialChapterId ? book.chapters.find((c) => c.id === initialChapterId) : book.chapters[0];
      setSelectedChapterId(ch?.id || book.chapters[0].id);
      setAnswers({});
      setSubmitted(false);
    }
  }, [initialBookId, initialChapterId]);

  const activeBook = useMemo(
    () => TRADING_BOOKS.find((b) => b.id === selectedBookId) ?? TRADING_BOOKS[0],
    [selectedBookId],
  );

  const activeChapter = useMemo(
    () => activeBook.chapters.find((c) => c.id === selectedChapterId) ?? activeBook.chapters[0],
    [activeBook, selectedChapterId],
  );

  const chapterCompleted = state.completedChapters.includes(activeChapter.id);
  const savedScore = state.chapterQuizScores[activeChapter.id];

  function chooseBook(bookId: string) {
    const b = TRADING_BOOKS.find((x) => x.id === bookId);
    if (!b) return;
    setSelectedBookId(b.id);
    setSelectedChapterId(b.chapters[0].id);
    setAnswers({});
    setSubmitted(false);
  }

  function chooseChapter(chapterId: string) {
    setSelectedChapterId(chapterId);
    setAnswers({});
    setSubmitted(false);
  }

  async function submitChapterQuiz() {
    const total = activeChapter.chapterQuestions.length;
    let score = 0;
    activeChapter.chapterQuestions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) score += 1;
    });
    setSubmitted(true);
    setSaving(true);
    try {
      await onRecordQuiz({
        scope: "book",
        targetId: activeChapter.id,
        title: `${activeBook.category} · Ch ${activeChapter.number}`,
        score,
        total,
        weakAreas: score / total < 0.7 ? [activeBook.category] : [],
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Digital Trading Knowledge Library · 10 Categories</p>
          <h1>Trading Knowledge Books</h1>
          <p className="academy-subtitle">
            Structured chapters with mathematical formulas, chart diagrams, revision notes, chapter-end checks, and attributed educational sources.
          </p>
        </div>
        <div className="academy-meta-summary tabular-nums">
          <span>
            Chapters Completed: <strong>{state.completedChapters.length}</strong> /{" "}
            {TRADING_BOOKS.reduce((acc, b) => acc + b.chapters.length, 0)}
          </span>
        </div>
      </header>

      <div className="academy-split-grid">
        <aside className="academy-list-rail" aria-label="Knowledge book categories">
          <span className="academy-section-label">10 Book Categories</span>
          {TRADING_BOOKS.map((book) => {
            const done = book.chapters.filter((c) => state.completedChapters.includes(c.id)).length;
            return (
              <button
                key={book.id}
                type="button"
                className={`academy-list-item ${activeBook.id === book.id ? "is-selected" : ""}`}
                onClick={() => chooseBook(book.id)}
              >
                <span className="academy-list-meta tabular-nums">
                  {done}/{book.chapters.length} chapters · ~{book.estimatedMinutes}m
                </span>
                <strong>{book.category}</strong>
              </button>
            );
          })}
        </aside>

        <div className="academy-detail-col">
          <section className="academy-card">
            <div className="academy-card-head">
              <div>
                <span className="academy-meta-line">{activeBook.category}</span>
                <h2>{activeBook.title}</h2>
                <p className="academy-prose-muted">{activeBook.subtitle}</p>
              </div>
              <button
                type="button"
                className="academy-btn-ghost"
                onClick={() =>
                  onAskTutor(
                    activeBook.category,
                    `Help me summarize and apply Chapter ${activeChapter.number} ("${activeChapter.title}") from ${activeBook.category}.`,
                  )
                }
              >
                Ask AI Tutor
              </button>
            </div>

            <div className="academy-toc-bar">
              <span className="academy-section-label">Table of Contents</span>
              <div className="academy-toc-list">
                {activeBook.chapters.map((ch) => {
                  const done = state.completedChapters.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className={`academy-toc-btn ${activeChapter.id === ch.id ? "is-active" : ""}`}
                      onClick={() => chooseChapter(ch.id)}
                    >
                      <span>Ch {ch.number}. {ch.title}</span>
                      <small>{done ? "Done" : "Read"}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="academy-sources-box">
              <span className="academy-section-label">Attributed Educational Sources</span>
              <ul>
                {activeBook.sources.map((src) => (
                  <li key={src.name}>
                    <strong>{src.name}:</strong> {src.scope}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <article className="academy-card">
            <div className="academy-card-head">
              <div>
                <span className="academy-meta-line">
                  Chapter {activeChapter.number} · {activeChapter.subtopics.join(" · ")}
                </span>
                <h2>{activeChapter.title}</h2>
              </div>
              <button
                type="button"
                disabled={saving}
                className={chapterCompleted ? "academy-btn-ghost" : "academy-btn-primary"}
                onClick={() => void onToggleChapter(activeChapter.id, activeChapter.title, !chapterCompleted)}
              >
                {chapterCompleted ? "Chapter Completed ✓" : "Mark Chapter Complete"}
              </button>
            </div>

            <div className="academy-topic-blocks">
              <section className="academy-subblock">
                <span className="academy-section-label">Simple Explanation</span>
                <p className="academy-prose">{activeChapter.simpleExplanation}</p>
              </section>

              <section className="academy-subblock">
                <span className="academy-section-label">Detailed Worked Example</span>
                <p className="academy-prose">{activeChapter.detailedExample}</p>
              </section>

              {activeChapter.formulas.length > 0 && (
                <section className="academy-subblock">
                  <span className="academy-section-label">Mathematical Formulas</span>
                  <div className="academy-stack">
                    {activeChapter.formulas.map((f) => (
                      <div key={f.name} className="academy-formula-box">
                        <strong>{f.name}</strong>
                        <code>{f.expression}</code>
                        <small>{f.note}</small>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="academy-subblock">
                <span className="academy-section-label">Charts &amp; Diagrams</span>
                <ChartDiagramSvg type={activeChapter.diagramType} caption={activeChapter.diagramCaption} />
              </section>

              <div className="academy-two-col-meta">
                <section className="academy-subblock">
                  <span className="academy-section-label">Important Definitions</span>
                  <ul className="academy-kv-list">
                    {activeChapter.definitions.map((d) => (
                      <li key={d.term}>
                        <strong>{d.term}</strong>
                        <span>{d.meaning}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="academy-subblock">
                  <span className="academy-section-label">Revision Notes</span>
                  <ul className="academy-bullet-list">
                    {activeChapter.revisionNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </section>
              </div>

              <section className="academy-subblock">
                <div className="academy-card-head">
                  <div>
                    <span className="academy-section-label">Chapter-End Review Questions</span>
                    <h3>Check Comprehension</h3>
                  </div>
                  {savedScore && (
                    <span className="academy-meta-line tabular-nums">
                      Best: {savedScore.bestScore}/{savedScore.total}
                    </span>
                  )}
                </div>

                <div className="academy-quiz-list">
                  {activeChapter.chapterQuestions.map((q, qIdx) => (
                    <fieldset key={q.prompt} className="academy-quiz-item">
                      <legend>{qIdx + 1}. {q.prompt}</legend>
                      <div className="academy-options">
                        {q.options.map((opt, oIdx) => {
                          const selected = answers[qIdx] === oIdx;
                          const isCorrect = oIdx === q.correctIndex;
                          const cls = submitted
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
                                name={`${activeChapter.id}-q-${qIdx}`}
                                checked={selected}
                                disabled={submitted}
                                onChange={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                      {submitted && <p className="academy-explanation">{q.explanation}</p>}
                    </fieldset>
                  ))}
                </div>

                <div className="academy-inline-actions">
                  {!submitted ? (
                    <button
                      type="button"
                      className="academy-btn-primary"
                      disabled={saving || Object.keys(answers).length < activeChapter.chapterQuestions.length}
                      onClick={() => void submitChapterQuiz()}
                    >
                      Submit Chapter Answers
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="academy-btn-ghost"
                      onClick={() => {
                        setAnswers({});
                        setSubmitted(false);
                      }}
                    >
                      Reset Questions
                    </button>
                  )}
                </div>
              </section>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
