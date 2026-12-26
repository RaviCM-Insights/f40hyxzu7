"use client";

import { useMemo } from "react";

import { computeStudyStreak } from "@/components/academy/academy-dashboard";
import { TRADING_BOOKS } from "@/lib/academy/books-data";
import { CANDLESTICK_PATTERNS } from "@/lib/academy/candlesticks-data";
import { LAB_EXERCISES } from "@/lib/academy/lab-data";
import { ALL_ROADMAP_TOPICS, ROADMAP_LEVELS, findRoadmapTopic } from "@/lib/academy/roadmap-data";
import type { AcademySection, AcademyState } from "@/types";

export function ProgressAnalytics({
  state,
  onNavigate,
  onOpenTopic,
}: {
  state: AcademyState;
  onNavigate: (section: AcademySection) => void;
  onOpenTopic: (topicId: string) => void;
}) {
  const totalTopics = ALL_ROADMAP_TOPICS.length;
  const totalChapters = TRADING_BOOKS.reduce((sum, b) => sum + b.chapters.length, 0);
  const totalCandlesticks = CANDLESTICK_PATTERNS.length;
  const streak = useMemo(() => computeStudyStreak(state.studyDates), [state.studyDates]);

  const quizStats = useMemo(() => {
    const byScope: Record<string, { attempts: number; sumPct: number }> = {
      roadmap: { attempts: 0, sumPct: 0 },
      book: { attempts: 0, sumPct: 0 },
      candlestick: { attempts: 0, sumPct: 0 },
      lab: { attempts: 0, sumPct: 0 },
    };
    for (const q of state.quizHistory) {
      const pct = (q.score / Math.max(1, q.total)) * 100;
      if (byScope[q.scope]) {
        byScope[q.scope].attempts += 1;
        byScope[q.scope].sumPct += pct;
      }
    }
    return byScope;
  }, [state.quizHistory]);

  const labsPassed = useMemo(() => {
    const passed = new Set<string>();
    for (const att of state.labAttempts) {
      if (att.score >= att.total) passed.add(att.targetId);
    }
    return passed.size;
  }, [state.labAttempts]);

  const weakTopics = useMemo(() => {
    return state.revisionQueue
      .map((id) => ({ id, lookup: findRoadmapTopic(id) }))
      .map(({ id, lookup }) => ({
        id,
        title: lookup ? `L${lookup.level.number}: ${lookup.topic.title}` : id,
      }));
  }, [state.revisionQueue]);

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Cross-Module Mastery &amp; Assessment History</p>
          <h1>Progress &amp; Analytics</h1>
          <p className="academy-subtitle">
            Track topic completion across Levels 1–10, book study depth, candlestick recognition accuracy, practice labs, and weak areas needing review.
          </p>
        </div>
        <div className="academy-meta-summary tabular-nums">
          <span>Active Study Days: <strong>{state.studyDates.length}</strong> · Streak: <strong>{streak}d</strong></span>
        </div>
      </header>

      <div className="academy-kpi-grid">
        <article className="academy-kpi-card">
          <span className="academy-section-label">Roadmap Mastery</span>
          <div className="academy-kpi-value tabular-nums">
            {state.completedTopics.length}/{totalTopics}
          </div>
          <p className="academy-kpi-meta tabular-nums">
            {Math.round((state.completedTopics.length / totalTopics) * 100)}% of Levels 1–10 complete
          </p>
        </article>
        <article className="academy-kpi-card">
          <span className="academy-section-label">Knowledge Books</span>
          <div className="academy-kpi-value tabular-nums">
            {state.completedChapters.length}/{totalChapters}
          </div>
          <p className="academy-kpi-meta tabular-nums">
            {Math.round((state.completedChapters.length / totalChapters) * 100)}% of chapters read
          </p>
        </article>
        <article className="academy-kpi-card">
          <span className="academy-section-label">Candlestick Mastery</span>
          <div className="academy-kpi-value tabular-nums">
            {state.masteredCandlesticks.length}/{totalCandlesticks}
          </div>
          <p className="academy-kpi-meta tabular-nums">
            {quizStats.candlestick.attempts > 0
              ? `Recognition Avg: ${Math.round(quizStats.candlestick.sumPct / quizStats.candlestick.attempts)}%`
              : "No candle drills graded yet"}
          </p>
        </article>
        <article className="academy-kpi-card">
          <span className="academy-section-label">Practical Labs Passed</span>
          <div className="academy-kpi-value tabular-nums">
            {labsPassed}/{LAB_EXERCISES.length}
          </div>
          <p className="academy-kpi-meta tabular-nums">
            {quizStats.lab.attempts > 0
              ? `Lab Avg: ${Math.round(quizStats.lab.sumPct / quizStats.lab.attempts)}%`
              : "No lab attempts yet"}
          </p>
        </article>
      </div>

      <div className="academy-dashboard-grid">
        <section className="academy-card">
          <div className="academy-card-head">
            <div>
              <span className="academy-section-label">Level-by-Level Breakdown</span>
              <h2>Roadmap Completion</h2>
            </div>
            <button type="button" className="academy-text-action" onClick={() => onNavigate("roadmap")}>
              Open Roadmap →
            </button>
          </div>
          <div className="academy-level-mini-list">
            {ROADMAP_LEVELS.map((lvl) => {
              const done = lvl.topics.filter((t) => state.completedTopics.includes(t.id)).length;
              const pct = Math.round((done / lvl.topics.length) * 100);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  className="academy-level-mini-row"
                  onClick={() => onOpenTopic(lvl.topics[0].id)}
                >
                  <div className="academy-level-mini-top">
                    <span>Level {lvl.number}: {lvl.title}</span>
                    <span className="tabular-nums">{done}/{lvl.topics.length} ({pct}%)</span>
                  </div>
                  <div className="academy-progress-track">
                    <div className="academy-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="academy-card">
          <div className="academy-card-head">
            <div>
              <span className="academy-section-label">Book Categories &amp; Revision Queue</span>
              <h2>Library &amp; Weak Areas</h2>
            </div>
            <button type="button" className="academy-text-action" onClick={() => onNavigate("books")}>
              Open Library →
            </button>
          </div>

          <div className="academy-level-mini-list">
            {TRADING_BOOKS.map((book) => {
              const done = book.chapters.filter((c) => state.completedChapters.includes(c.id)).length;
              const pct = Math.round((done / book.chapters.length) * 100);
              return (
                <div key={book.id} className="academy-level-mini-row is-static">
                  <div className="academy-level-mini-top">
                    <span>{book.category}</span>
                    <span className="tabular-nums">{done}/{book.chapters.length}</span>
                  </div>
                  <div className="academy-progress-track">
                    <div className="academy-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="academy-subblock">
            <span className="academy-section-label">Flagged Revision Topics ({weakTopics.length})</span>
            {weakTopics.length === 0 ? (
              <p className="academy-prose-muted">No items currently queued for revision.</p>
            ) : (
              <ul className="academy-row-list">
                {weakTopics.map((item) => (
                  <li key={item.id}>
                    <div><strong>{item.title}</strong></div>
                    <button type="button" className="academy-btn-ghost" onClick={() => onOpenTopic(item.id)}>
                      Review
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="academy-card">
        <div className="academy-card-head">
          <div>
            <span className="academy-section-label">Assessment Ledger</span>
            <h2>Quiz &amp; Lab Score History</h2>
          </div>
          <span className="academy-meta-line tabular-nums">{state.quizHistory.length} recorded</span>
        </div>

        {state.quizHistory.length === 0 ? (
          <div className="academy-empty-box">
            <p>Submit topic knowledge tests, chapter quizzes, candlestick drills, or practical labs to build your evaluation ledger.</p>
          </div>
        ) : (
          <div className="academy-table-wrap">
            <table className="academy-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Assessment</th>
                  <th>Score</th>
                  <th>Accuracy</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {state.quizHistory.slice(0, 25).map((q) => {
                  const pct = Math.round((q.score / Math.max(1, q.total)) * 100);
                  return (
                    <tr key={q.id}>
                      <td>{q.scope.toUpperCase()}</td>
                      <td>{q.title}</td>
                      <td className="tabular-nums">{q.score}/{q.total}</td>
                      <td className="tabular-nums">{pct}%</td>
                      <td className="tabular-nums">
                        {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
                          new Date(q.completedAt),
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
