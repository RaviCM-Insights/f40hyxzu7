"use client";

import type { FormEvent } from "react";
import { useMemo, useState } from "react";

import type { AcademyState, DemoJournalEntry } from "@/types";

const SAMPLE_DEMO_ENTRIES: Omit<DemoJournalEntry, "id" | "plannedRR" | "realizedR" | "outcome" | "createdAt">[] = [
  {
    pair: "EUR/USD",
    direction: "long",
    timeframe: "H4",
    entryPrice: 1.081,
    stopLoss: 1.0785,
    takeProfit: 1.0875,
    exitPrice: 1.0875,
    riskPercent: 1.0,
    setup: "Role-Reversal Support + Hammer",
    entryReason: "[Sample Practice] D1 bullish structure; H4 swept 1.0790 liquidity pool and closed bullishly above broken ceiling.",
    exitReason: "Target reached prior H4 swing supply.",
    emotionalNote: "Waited patiently for candle close instead of chasing.",
    emotionTag: "disciplined",
    lessonLearned: "Waiting for close confirmation kept invalidation tight (25 pips) for clean 2.6R structure.",
  },
  {
    pair: "GBP/USD",
    direction: "short",
    timeframe: "H1",
    entryPrice: 1.268,
    stopLoss: 1.271,
    takeProfit: 1.261,
    exitPrice: 1.271,
    riskPercent: 1.0,
    setup: "Double Top Neckline Retest",
    entryReason: "[Sample Practice] Shorted early before H1 close confirmation below neckline.",
    exitReason: "Stopped out when London session swept high.",
    emotionalNote: "Felt rushed to catch the move before US open.",
    emotionTag: "fomo",
    lessonLearned: "Never enter before neckline breakdown closes decisively; strict 1% cap protected account.",
  },
  {
    pair: "USD/JPY",
    direction: "long",
    timeframe: "H4",
    entryPrice: 149.4,
    stopLoss: 148.9,
    takeProfit: 150.65,
    exitPrice: 150.3,
    riskPercent: 0.75,
    setup: "Ascending Triangle Breakout Retest",
    entryReason: "[Sample Practice] Higher lows compressed under 149.40 before H4 body close breakout and gentle retest.",
    exitReason: "Closed manually ahead of central bank rate announcement to avoid spread spike.",
    emotionalNote: "Calm execution aligned with risk rules.",
    emotionTag: "calm",
    lessonLearned: "Reducing news exposure ahead of red-folder events preserved +1.8R without event gap risk.",
  },
];

export function TradingJournal({
  state,
  onCreateEntry,
  onDeleteEntry,
  onAskTutor,
}: {
  state: AcademyState;
  onCreateEntry: (
    payload: Omit<DemoJournalEntry, "id" | "plannedRR" | "realizedR" | "outcome" | "createdAt">,
  ) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
  onAskTutor: (topicTitle: string, prompt: string) => void;
}) {
  const [pair, setPair] = useState("EUR/USD");
  const [direction, setDirection] = useState<"long" | "short">("long");
  const [timeframe, setTimeframe] = useState("H4");
  const [entryPrice, setEntryPrice] = useState("1.0820");
  const [stopLoss, setStopLoss] = useState("1.0790");
  const [takeProfit, setTakeProfit] = useState("1.0895");
  const [exitPrice, setExitPrice] = useState("1.0895");
  const [riskPercent, setRiskPercent] = useState(String(state.preferences.defaultRiskPercent || 1.0));
  const [setup, setSetup] = useState("Pullback Retest + Rejection");
  const [emotionTag, setEmotionTag] = useState<DemoJournalEntry["emotionTag"]>("disciplined");
  const [entryReason, setEntryReason] = useState("");
  const [exitReason, setExitReason] = useState("");
  const [emotionalNote, setEmotionalNote] = useState("");
  const [lessonLearned, setLessonLearned] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const stats = useMemo(() => {
    const entries = state.journalEntries;
    if (!entries.length) return null;
    const wins = entries.filter((e) => e.outcome === "win");
    const losses = entries.filter((e) => e.outcome === "loss");
    const totalR = entries.reduce((sum, e) => sum + e.realizedR, 0);
    const grossWinR = wins.reduce((sum, e) => sum + Math.max(0, e.realizedR), 0);
    const grossLossR = Math.abs(losses.reduce((sum, e) => sum + Math.min(0, e.realizedR), 0));
    const avgPlannedRR = entries.reduce((sum, e) => sum + e.plannedRR, 0) / entries.length;
    const winRate = (wins.length / entries.length) * 100;
    const expectancyR = totalR / entries.length;
    const profitFactor = grossLossR > 0 ? grossWinR / grossLossR : grossWinR > 0 ? null : 0;

    const byEmotion = new Map<string, { count: number; netR: number }>();
    for (const e of entries) {
      const cur = byEmotion.get(e.emotionTag) ?? { count: 0, netR: 0 };
      byEmotion.set(e.emotionTag, { count: cur.count + 1, netR: cur.netR + e.realizedR });
    }

    return {
      total: entries.length,
      wins: wins.length,
      losses: losses.length,
      winRate,
      expectancyR,
      totalR,
      profitFactor,
      avgPlannedRR,
      byEmotion: [...byEmotion.entries()],
    };
  }, [state.journalEntries]);

  async function submitEntry(event: FormEvent) {
    event.preventDefault();
    setError("");
    const ep = Number(entryPrice);
    const sl = Number(stopLoss);
    const tp = Number(takeProfit);
    const ex = Number(exitPrice);
    const rp = Number(riskPercent);
    if (!pair.trim() || !Number.isFinite(ep) || !Number.isFinite(sl) || !Number.isFinite(tp) || !Number.isFinite(ex) || !Number.isFinite(rp)) {
      setError("Please provide valid numeric price levels and risk percentage.");
      return;
    }
    if (Math.abs(ep - sl) === 0) {
      setError("Stop-loss price must differ from entry price so R-multiples can be calculated.");
      return;
    }
    setBusy(true);
    try {
      await onCreateEntry({
        pair: pair.trim().toUpperCase(),
        direction,
        timeframe,
        entryPrice: ep,
        stopLoss: sl,
        takeProfit: tp,
        exitPrice: ex,
        riskPercent: rp,
        setup: setup.trim() || "Price Action Setup",
        entryReason,
        exitReason,
        emotionalNote,
        emotionTag,
        lessonLearned,
      });
      setEntryReason("");
      setExitReason("");
      setEmotionalNote("");
      setLessonLearned("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save demo journal entry.");
    } finally {
      setBusy(false);
    }
  }

  async function loadSampleEntries() {
    setBusy(true);
    setError("");
    try {
      for (const item of SAMPLE_DEMO_ENTRIES) {
        await onCreateEntry(item);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add sample demo entries.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="academy-page">
      <header className="academy-page-header">
        <div>
          <p className="academy-eyebrow">Hypothetical &amp; Demo Practice Log · Strictly Educational</p>
          <h1>Trading Journal</h1>
          <p className="academy-subtitle">
            Log demo chart exercises and backtest scenarios with entry rationale, stop-loss R-multiples, emotional state, and post-trade lessons. All statistics compute strictly from your logged entries.
          </p>
        </div>
        <div className="academy-header-actions">
          <button
            type="button"
            className="academy-btn-ghost"
            disabled={busy}
            onClick={() => void loadSampleEntries()}
          >
            Add 3 Sample Demo Entries
          </button>
          <button
            type="button"
            className="academy-btn-primary"
            onClick={() =>
              onAskTutor(
                "Trading Journal Review",
                stats
                  ? `Review my demo trading journal metrics (${stats.total} logged demo entries, ${stats.winRate.toFixed(1)}% win rate, ${stats.expectancyR.toFixed(2)}R expectancy, ${stats.totalR.toFixed(2)}R cumulative) and help me spot behavioral or risk discipline improvements.`
                  : "How should a Forex student structure a demo trading journal to eliminate emotional FOMO and track R-multiples accurately?",
              )
            }
          >
            Review With AI Tutor
          </button>
        </div>
      </header>

      <div className="academy-kpi-grid">
        <article className="academy-kpi-card">
          <span className="academy-section-label">Logged Demo Entries</span>
          <div className="academy-kpi-value tabular-nums">{stats ? stats.total : 0}</div>
          <p className="academy-kpi-meta tabular-nums">
            {stats ? `${stats.wins} wins · ${stats.losses} losses` : "No hypothetical trades logged yet"}
          </p>
        </article>
        <article className="academy-kpi-card">
          <span className="academy-section-label">Demo Win Rate</span>
          <div className="academy-kpi-value tabular-nums">{stats ? `${stats.winRate.toFixed(1)}%` : "—"}</div>
          <p className="academy-kpi-meta tabular-nums">
            Avg Planned R:R: {stats ? `${stats.avgPlannedRR.toFixed(2)}R` : "—"}
          </p>
        </article>
        <article className="academy-kpi-card">
          <span className="academy-section-label">Realized Expectancy</span>
          <div className="academy-kpi-value tabular-nums">
            {stats ? `${stats.expectancyR >= 0 ? "+" : ""}${stats.expectancyR.toFixed(2)}R` : "—"}
          </div>
          <p className="academy-kpi-meta tabular-nums">
            Net Cumulative: {stats ? `${stats.totalR >= 0 ? "+" : ""}${stats.totalR.toFixed(2)}R` : "—"}
          </p>
        </article>
        <article className="academy-kpi-card">
          <span className="academy-section-label">Profit Factor (in R)</span>
          <div className="academy-kpi-value tabular-nums">
            {stats ? (stats.profitFactor === null ? "No Losses" : stats.profitFactor.toFixed(2)) : "—"}
          </div>
          <p className="academy-kpi-meta">Before spread/commission variations</p>
        </article>
      </div>

      <div className="academy-journal-grid">
        <form className="academy-card academy-journal-form" onSubmit={(e) => void submitEntry(e)}>
          <div className="academy-card-head">
            <div>
              <span className="academy-section-label">New Hypothetical Entry</span>
              <h2>Log Demo Scenario</h2>
            </div>
          </div>

          {error && <div className="notice notice-error" role="alert">{error}</div>}

          <div className="academy-form-row">
            <label className="academy-field">
              <span>Currency Pair</span>
              <input value={pair} onChange={(e) => setPair(e.target.value)} placeholder="EUR/USD" required maxLength={20} />
            </label>
            <label className="academy-field">
              <span>Direction</span>
              <select value={direction} onChange={(e) => setDirection(e.target.value as "long" | "short")}>
                <option value="long">Long (Buy)</option>
                <option value="short">Short (Sell)</option>
              </select>
            </label>
            <label className="academy-field">
              <span>Timeframe</span>
              <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
                <option value="M15">M15</option>
                <option value="H1">H1</option>
                <option value="H4">H4</option>
                <option value="D1">D1</option>
              </select>
            </label>
          </div>

          <div className="academy-form-row">
            <label className="academy-field">
              <span>Entry Price</span>
              <input type="number" step="any" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} required />
            </label>
            <label className="academy-field">
              <span>Stop-Loss</span>
              <input type="number" step="any" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} required />
            </label>
            <label className="academy-field">
              <span>Take-Profit</span>
              <input type="number" step="any" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} required />
            </label>
            <label className="academy-field">
              <span>Actual Demo Exit</span>
              <input type="number" step="any" value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} required />
            </label>
          </div>

          <div className="academy-form-row">
            <label className="academy-field">
              <span>Risk % of Account</span>
              <input type="number" step="0.05" min="0.05" max="100" value={riskPercent} onChange={(e) => setRiskPercent(e.target.value)} required />
            </label>
            <label className="academy-field">
              <span>Setup / Strategy</span>
              <input value={setup} onChange={(e) => setSetup(e.target.value)} maxLength={100} />
            </label>
            <label className="academy-field">
              <span>Psychological State</span>
              <select value={emotionTag} onChange={(e) => setEmotionTag(e.target.value as DemoJournalEntry["emotionTag"])}>
                <option value="disciplined">Disciplined</option>
                <option value="calm">Calm</option>
                <option value="impatient">Impatient</option>
                <option value="fomo">FOMO</option>
                <option value="fearful">Fearful</option>
              </select>
            </label>
          </div>

          <label className="academy-field">
            <span>Entry Reason &amp; Structural Context</span>
            <textarea rows={2} value={entryReason} onChange={(e) => setEntryReason(e.target.value)} placeholder="Higher timeframe bias, zone, confirmation candle, spread check..." />
          </label>
          <label className="academy-field">
            <span>Exit Reason</span>
            <textarea rows={2} value={exitReason} onChange={(e) => setExitReason(e.target.value)} placeholder="Why the trade closed where it did..." />
          </label>
          <label className="academy-field">
            <span>Emotional Note</span>
            <input value={emotionalNote} onChange={(e) => setEmotionalNote(e.target.value)} placeholder="How did you feel before, during, and after?" />
          </label>
          <label className="academy-field">
            <span>Lesson Learned</span>
            <textarea rows={2} value={lessonLearned} onChange={(e) => setLessonLearned(e.target.value)} placeholder="One concrete adjustment for future practice..." />
          </label>

          <button type="submit" className="academy-btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save Demo Journal Entry"}
          </button>
        </form>

        <div className="academy-detail-col">
          {stats && stats.byEmotion.length > 0 && (
            <section className="academy-card">
              <span className="academy-section-label">Psychology Attribution</span>
              <h2>Realized R by Emotional State</h2>
              <div className="academy-stat-row">
                {stats.byEmotion.map(([tag, info]) => (
                  <div key={tag} className="academy-stat-cell">
                    <span>{tag.toUpperCase()} ({info.count})</span>
                    <strong className="tabular-nums">{info.netR >= 0 ? "+" : ""}{info.netR.toFixed(2)}R</strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="academy-card">
            <div className="academy-card-head">
              <div>
                <span className="academy-section-label">Demo Ledger</span>
                <h2>Recorded Scenarios ({state.journalEntries.length})</h2>
              </div>
            </div>

            {state.journalEntries.length === 0 ? (
              <div className="academy-empty-box">
                <p>Your demo journal is empty. Log a hypothetical setup on the left or insert 3 sample practice scenarios to inspect R-multiple analytics.</p>
              </div>
            ) : (
              <div className="academy-journal-list">
                {state.journalEntries.map((entry) => (
                  <article key={entry.id} className="academy-journal-item">
                    <div className="academy-journal-top">
                      <div>
                        <strong>{entry.pair} · {entry.direction.toUpperCase()} · {entry.timeframe}</strong>
                        <span className="academy-meta-line">
                          {entry.setup} · Emotion: {entry.emotionTag} · Risk {entry.riskPercent}%
                        </span>
                      </div>
                      <div className="academy-journal-r tabular-nums">
                        <span className={`academy-r-outcome is-${entry.outcome}`}>
                          {entry.realizedR >= 0 ? "+" : ""}{entry.realizedR.toFixed(2)}R ({entry.outcome.toUpperCase()})
                        </span>
                        <small>Planned {entry.plannedRR.toFixed(2)}R</small>
                      </div>
                    </div>
                    <p className="academy-journal-prices tabular-nums">
                      Entry {entry.entryPrice} · SL {entry.stopLoss} · TP {entry.takeProfit} · Exit {entry.exitPrice}
                    </p>
                    {entry.entryReason && <p className="academy-prose-muted"><strong>Thesis:</strong> {entry.entryReason}</p>}
                    {entry.lessonLearned && <p className="academy-prose-muted"><strong>Lesson:</strong> {entry.lessonLearned}</p>}
                    <div className="academy-journal-foot">
                      <time dateTime={entry.createdAt}>
                        {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
                          new Date(entry.createdAt),
                        )}
                      </time>
                      <button
                        type="button"
                        className="academy-text-action"
                        onClick={() => void onDeleteEntry(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}
