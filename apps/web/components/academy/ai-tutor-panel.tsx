"use client";

import type { FormEvent, KeyboardEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import type { AcademyState, Source } from "@/types";

export interface TutorContext {
  section?: string;
  topicTitle?: string;
  bookTitle?: string;
  candlestickTitle?: string;
  calculatorTitle?: string;
  labTitle?: string;
}

interface TutorTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  model?: string;
}

const STARTER_PROMPTS = [
  "Explain market structure (HH/HL vs LH/LL) and show how to spot a fakeout.",
  "Why does risk of ruin rise exponentially when risk per trade jumps from 1% to 5%?",
  "Teach me how spread and slippage affect a 20-pip stop-loss strategy.",
  "Quiz me with a realistic scenario and verify if I truly understand.",
];

export function AiTutorPanel({
  mode,
  context,
  initialPrompt,
  onClearInitialPrompt,
  onStateUpdated,
  onCloseDrawer,
}: {
  mode: "page" | "drawer";
  context: TutorContext;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
  onStateUpdated: (state: AcademyState) => void;
  onCloseDrawer?: () => void;
}) {
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const consumedPromptRef = useRef<string>("");
  const turnsRef = useRef<TutorTurn[]>([]);
  turnsRef.current = turns;
  const busyRef = useRef(false);
  busyRef.current = busy;

  const sendQuestion = useCallback(
    async (questionText: string) => {
      const clean = questionText.trim();
      if (!clean || busyRef.current) return;
      setError("");
      setDraft("");
      const historySnapshot = turnsRef.current.slice(-8).map((t) => ({ role: t.role, content: t.content }));
      const userTurn: TutorTurn = { id: crypto.randomUUID(), role: "user", content: clean };
      setTurns((prev) => [...prev, userTurn]);
      setBusy(true);
      try {
        const res = await api.askTradingTutor({
          message: clean,
          context,
          history: historySnapshot,
        });
        setTurns((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: res.reply,
            sources: res.sources,
            model: res.model,
          },
        ]);
        onStateUpdated(res.state);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Could not reach the AI Trading Tutor.");
      } finally {
        setBusy(false);
      }
    },
    [context, onStateUpdated],
  );

  useEffect(() => {
    if (initialPrompt && initialPrompt !== consumedPromptRef.current) {
      consumedPromptRef.current = initialPrompt;
      onClearInitialPrompt?.();
      void sendQuestion(initialPrompt);
    }
  }, [initialPrompt, onClearInitialPrompt, sendQuestion]);

  useEffect(() => {
    if (turns.length > 0 || busy) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [turns.length, busy]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void sendQuestion(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendQuestion(draft);
    }
  }

  const activeFocusLabel = [
    context.topicTitle,
    context.bookTitle,
    context.candlestickTitle,
    context.calculatorTitle,
    context.labTitle,
    context.section ? `Section: ${context.section}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className={mode === "drawer" ? "academy-tutor-drawer-inner" : "academy-page academy-tutor-page"}>
      <header className="academy-tutor-header">
        <div>
          <p className="academy-eyebrow">Structured Forex Educator · Signal-Free</p>
          {mode === "page" ? <h1>AI Trading Tutor</h1> : <h2>AI Trading Tutor</h2>}
          {activeFocusLabel && (
            <p className="academy-meta-line">Active Study Context: {activeFocusLabel}</p>
          )}
        </div>
        <div className="academy-inline-actions">
          {turns.length > 0 && (
            <button type="button" className="academy-btn-ghost" onClick={() => setTurns([])}>
              Clear Session
            </button>
          )}
          {mode === "drawer" && onCloseDrawer && (
            <button
              type="button"
              className="academy-icon-close"
              aria-label="Close AI Trading Tutor"
              onClick={onCloseDrawer}
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
      </header>

      <div className="academy-tutor-notice">
        Educational mentoring only: connects concepts to risk math, spread/slippage limits, and failure conditions. Refuses live trade signals or price predictions. Integrates your uploaded Knowledge Base documents and saved Memories automatically.
      </div>

      <div className="academy-tutor-scroll" role="log" aria-live="polite">
        {turns.length === 0 ? (
          <div className="academy-tutor-empty">
            <h3>Ask any Forex, price action, psychology, or risk question</h3>
            <p>Choose a guided prompt or ask about the topic currently open in your workspace:</p>
            <div className="academy-starter-grid">
              {STARTER_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="academy-starter-btn"
                  onClick={() => void sendQuestion(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((turn) => (
            <article key={turn.id} className={`academy-tutor-msg is-${turn.role}`}>
              <div className="academy-tutor-msg-head">
                <strong>{turn.role === "user" ? "Student" : "AI Trading Tutor"}</strong>
                {turn.model && <span className="academy-meta-line">{turn.model}</span>}
              </div>
              {turn.role === "assistant" ? (
                <div className="markdown-body">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{turn.content}</ReactMarkdown>
                </div>
              ) : (
                <p>{turn.content}</p>
              )}
              {turn.sources && turn.sources.length > 0 && (
                <details className="source-list">
                  <summary>Knowledge Base excerpts referenced ({turn.sources.length})</summary>
                  <div className="source-cards">
                    {turn.sources.map((src) => (
                      <article key={`${src.document_id}-${src.excerpt.slice(0, 16)}`}>
                        <strong>{src.filename}</strong>
                        <p>{src.excerpt}</p>
                      </article>
                    ))}
                  </div>
                </details>
              )}
            </article>
          ))
        )}
        {busy && <p className="academy-tutor-thinking" role="status">Preparing structured educational explanation…</p>}
        <div ref={endRef} />
      </div>

      {error && <div className="notice notice-error" role="alert">{error}</div>}

      <form className="academy-tutor-form" onSubmit={onSubmit}>
        <textarea
          rows={2}
          value={draft}
          disabled={busy}
          maxLength={6000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about price action, stop-loss placement, EV formulas, or test your thesis…"
          aria-label="Ask the AI Trading Tutor"
        />
        <button type="submit" className="academy-btn-primary" disabled={busy || !draft.trim()}>
          {busy ? "Thinking…" : "Ask Tutor"}
        </button>
      </form>
    </section>
  );
}
