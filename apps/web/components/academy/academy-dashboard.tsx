"use client";

import { useMemo } from "react";

import { TRADING_BOOKS } from "@/lib/academy/books-data";
import { CANDLESTICK_PATTERNS } from "@/lib/academy/candlesticks-data";
import { ALL_ROADMAP_TOPICS, ROADMAP_LEVELS, findRoadmapTopic } from "@/lib/academy/roadmap-data";
import type { AcademySection, AcademyState } from "@/types";

export function computeStudyStreak(studyDates: string[]): number {
  if (!studyDates.length) return 0;
  const set = new Set(studyDates);
  const today = new Date();
  let streak = 0;
  for (let offset = 0; offset < 365; offset++) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    if (set.has(iso)) {
      streak += 1;
    } else if (offset !== 0) {
      break;
    }
  }
  return streak;
}

export function AcademyDashboard({
  state,
  studentEmail,
  onNavigate,
  onOpenTopic,
  onOpenTutor,
}: {
  state: AcademyState;
  studentEmail: string;
  onNavigate: (section: AcademySection) => void;
  onOpenTopic: (topicId: string) => void;
  onOpenTutor: (prompt: string) => void;
}) {
  const totalTopics = ALL_ROADMAP_TOPICS.length;
  const completedTopics = state.completedTopics.length;
  const totalChapters = TRADING_BOOKS.reduce((acc, b) => acc + b.chapters.length, 0);
  const completedChapters = state.completedChapters.length;
  const totalCandlesticks = CANDLESTICK_PATTERNS.length;
  const masteredCandlesticks = state.masteredCandlesticks.length;

  const overallPct = Math.round(
    ((completedTopics + completedChapters + masteredCandlesticks) /
      Math.max(1, totalTopics + totalChapters + totalCandlesticks)) *
      100,
  );

  const currentLevel = useMemo(() => {
    for (const lvl of ROADMAP_LEVELS) {
      const doneInLevel = lvl.topics.filter((t) => state.completedTopics.includes(t.id)).length;
      if (doneInLevel < lvl.topics.length) return lvl;
    }
    return ROADMAP_LEVELS[ROADMAP_LEVELS.length - 1];
  }, [state.completedTopics]);

  const nextRecommendedTopic = useMemo(() => {
    if (state.revisionQueue.length > 0) {
      const found = findRoadmapTopic(state.revisionQueue[0]);
      if (found) return { ...found, reason: "Needs revision after recent quiz" };
    }
    for (const lvl of ROADMAP_LEVELS) {
      const next = lvl.topics.find((t) => !state.completedTopics.includes(t.id));
      if (next) return { level: lvl, topic: next, reason: `Next step in Level ${lvl.number}: ${lvl.title}` };
    }
    return {
      level: ROADMAP_LEVELS[9],
      topic: ROADMAP_LEVELS[9].topics[0],
      reason: "Curriculum complete — review independent analysis capstone",
    };
  }, [state.completedTopics, state.revisionQueue]);

  const quizAvg = useMemo(() => {
    if (!state.quizHistory.length) return null;
    const sumPct = state.quizHistory.reduce((acc, q) => acc + (q.score / Math.max(1, q.total)) * 100, 0);
    return Math.round(sumPct / state.quizHistory.length);
  }, [state.quizHistory]);

  const labAccuracy = useMemo(() => {
    if (!state.labAttempts.length) return null;
    const sumPct = state.labAttempts.reduce((acc, q) => acc + (q.score / Math.max(1, q.total)) * 100, 0);
    return Math.round(sumPct / state.labAttempts.length);
  }, [state.labAttempts]);

  const streak = useMemo(() => computeStudyStreak(state.studyDates), [state.studyDates]);

  const weakTopicEntries = useMemo(() => {
    const items: { id: string; title: string; detail: string }[] = [];
    for (const id of state.revisionQueue) {
      const found = findRoadmapTopic(id);
      if (found) {
        items.push({
          id,
          title: found.topic.title,
          detail: `Level ${found.level.number} · Flagged for revision`,
        });
      }
    }
    for (const [topicId, summary] of Object.entries(state.topicQuizScores)) {
      if (summary.bestScore / Math.max(1, summary.total) < 0.7 && !items.some((i) => i.id === topicId)) {
        const found = findRoadmapTopic(topicId);
        if (found) {
          items.push({
            id: topicId,
            title: found.topic.title,
            detail: `Best quiz ${summary.bestScore}/${summary.total}`,
          });
        }
      }
    }
    return items.slice(0, 6);
  }, [state.revisionQueue, state.topicQuizScores]);

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Personal Forex Learning Workstation · {studentEmail}</p>
          <h1>Trading Academy Dashboard</h1>
          <p className="academy-subtitle">
            Structured from foundational market mechanics through price action, quantitative risk math, and independent chart analysis.
          </p>
        </div>
        <div className="academy-header-actions">
          <button
            type="button"
            className="academy-btn-primary"
            onClick={() => onOpenTopic(nextRecommendedTopic.topic.id)}
          >
            Continue: {nextRecommendedTopic.topic.title}
          </button>
          <button
            type="button"
            className="academy-btn-ghost"
            onClick={() =>
              onOpenTutor(
                `Create a focused 15-minute study session for me based on Level ${currentLevel.number} (${currentLevel.title}).`,
              )
            }
          >
            Ask AI Tutor
          </button>
        </div>
      </header>

      <div className="academy-kpi-grid">
        <article className="academy-kpi-card">
          <span className="academy-section-label">Overall Mastery</span>
          <div className="academy-kpi-value tabular-nums">{overallPct}%</div>
          <p className="academy-kpi-meta tabular-nums">
            {completedTopics}/{totalTopics} topics · {completedChapters}/{totalChapters} chapters · {masteredCandlesticks}/{totalCandlesticks} candles
          </p>
          <div className="academy-progress-track">
            <div className="academy-progress-fill" style={{ width: `${overallPct}%` }} />
          </div>
        </article>

        <article className="academy-kpi-card">
          <span className="academy-section-label">Current Roadmap Level</span>
          <div className="academy-kpi-value tabular-nums">Level {currentLevel.number}</div>
          <p className="academy-kpi-meta">{currentLevel.title}</p>
          <button type="button" className="academy-text-action" onClick={() => onNavigate("roadmap")}>
            Open Roadmap →
          </button>
        </article>

        <article className="academy-kpi-card">
          <span className="academy-section-label">Quiz &amp; Lab Accuracy</span>
          <div className="academy-kpi-value tabular-nums">
            {quizAvg !== null ? `${quizAvg}%` : "—"}
          </div>
          <p className="academy-kpi-meta tabular-nums">
            Lab Accuracy: {labAccuracy !== null ? `${labAccuracy}%` : "No labs submitted"} · {state.quizHistory.length} total attempts
          </p>
        </article>

        <article className="academy-kpi-card">
          <span className="academy-section-label">Study Streak &amp; Demo Log</span>
          <div className="academy-kpi-value tabular-nums">
            {streak} {streak === 1 ? "day" : "days"}
          </div>
          <p className="academy-kpi-meta tabular-nums">
            {state.journalEntries.length} demo journal {state.journalEntries.length === 1 ? "entry" : "entries"} · {state.preferences.dailyGoalMinutes} min/day goal
          </p>
        </article>
      </div>

      <div className="academy-dashboard-grid">
        <section className="academy-card">
          <div className="academy-card-head">
            <div>
              <span className="academy-section-label">Personalized Recommendation</span>
              <h2>{nextRecommendedTopic.topic.title}</h2>
            </div>
            <span className="academy-meta-line">Level {nextRecommendedTopic.level.number}</span>
          </div>
          <p className="academy-prose">{nextRecommendedTopic.reason}</p>
          <p className="academy-prose-muted">{nextRecommendedTopic.topic.simpleExplanation}</p>
          <div className="academy-inline-actions">
            <button
              type="button"
              className="academy-btn-primary"
              onClick={() => onOpenTopic(nextRecommendedTopic.topic.id)}
            >
              Study Topic
            </button>
            <button type="button" className="academy-btn-ghost" onClick={() => onNavigate("lab")}>
              Practice in Lab
            </button>
            <button type="button" className="academy-btn-ghost" onClick={() => onNavigate("math")}>
              Risk Calculators (15)
            </button>
          </div>
        </section>

        <section className="academy-card">
          <div className="academy-card-head">
            <div>
              <span className="academy-section-label">Revision Reminders &amp; Weak Topics</span>
              <h2>Targeted Review Queue</h2>
            </div>
            <span className="academy-meta-line tabular-nums">{weakTopicEntries.length} flagged</span>
          </div>
          {weakTopicEntries.length === 0 ? (
            <div className="academy-empty-box">
              <p>No weak topics flagged yet. Topics scoring below 70% on knowledge tests appear here automatically for spaced revision.</p>
              <button type="button" className="academy-text-action" onClick={() => onNavigate("roadmap")}>
                Take a topic knowledge test →
              </button>
            </div>
          ) : (
            <ul className="academy-row-list">
              {weakTopicEntries.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </div>
                  <button type="button" className="academy-btn-ghost" onClick={() => onOpenTopic(item.id)}>
                    Review
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="academy-card">
          <div className="academy-card-head">
            <div>
              <span className="academy-section-label">Curriculum Progress</span>
              <h2>Levels 1 – 10 Breakdown</h2>
            </div>
            <button type="button" className="academy-text-action" onClick={() => onNavigate("analytics")}>
              Full Analytics →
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
                    <span>L{lvl.number} · {lvl.title}</span>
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
              <span className="academy-section-label">Recent Study Activity</span>
              <h2>Session Timeline</h2>
            </div>
            <span className="academy-meta-line tabular-nums">{state.recentActivity.length} logged</span>
          </div>
          {state.recentActivity.length === 0 ? (
            <div className="academy-empty-box">
              <p>Complete a roadmap lesson, test a candlestick pattern, or run a practice lab to record your learning log.</p>
            </div>
          ) : (
            <ul className="academy-activity-list">
              {state.recentActivity.slice(0, 7).map((act) => (
                <li key={act.id}>
                  <div>
                    <strong>{act.title}</strong>
                    <span>{act.detail}</span>
                  </div>
                  <time className="tabular-nums" dateTime={act.timestamp}>
                    {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
                      new Date(act.timestamp),
                    )}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <footer className="academy-disclaimer-banner">
        <strong>Educational Scope Notice:</strong> This Personal AI Trading Academy teaches Forex market structure, mathematics, risk discipline, and demo analysis only. It does not execute trades, connect to brokers, provide live signals, or project guaranteed returns.
      </footer>
    </section>
  );
}
