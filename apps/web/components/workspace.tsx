"use client";

import type { ChangeEvent, FormEvent, KeyboardEvent, ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  ArrowRightIcon,
  ArrowUpIcon,
  BookIcon,
  BrandMarkIcon,
  ChartIcon,
  ChatIcon,
  CloseIcon,
  CodeIcon,
  CopyIcon,
  DocumentIcon,
  DownloadIcon,
  EditIcon,
  LogoutIcon,
  MemoryIcon,
  MenuIcon,
  MoonIcon,
  PanelCollapseIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  SettingsIcon,
  StopIcon,
  SunIcon,
  VoiceIcon,
  VolumeIcon,
} from "@/components/icons";
import { ApiError, api, streamMessage } from "@/lib/api";
import type { AssistantSettings, Conversation, DocumentFile, Message, Source, SpeechVoiceOptions, User } from "@/types";
import { DocumentsPanel } from "@/components/documents-panel";
import { MemoryPanel } from "@/components/memory-panel";
import { SettingsPanel } from "@/components/settings-panel";

type Section = "chat" | "voice" | "memories" | "documents" | "settings";

type LiveRecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type LiveRecognitionEvent = { resultIndex: number; results: ArrayLike<LiveRecognitionResult> };
type LiveRecognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((event: LiveRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type RecognitionWindow = Window & { SpeechRecognition?: new () => LiveRecognition; webkitSpeechRecognition?: new () => LiveRecognition };
type VoiceHistoryEntry = { id: string; text: string; createdAt: string };

const navItems: { id: Section; label: string }[] = [
  { id: "chat", label: "Conversations" },
  { id: "voice", label: "Voice assistant" },
  { id: "memories", label: "Memories" },
  { id: "documents", label: "Knowledge base" },
  { id: "settings", label: "Settings & tools" },
];

function renderNavIcon(id: Section) {
  switch (id) {
    case "chat":
      return <ChatIcon width={16} height={16} />;
    case "voice":
      return <VoiceIcon width={16} height={16} />;
    case "memories":
      return <MemoryIcon width={16} height={16} />;
    case "documents":
      return <DocumentIcon width={16} height={16} />;
    case "settings":
      return <SettingsIcon width={16} height={16} />;
  }
}

const SPEECH_INPUT_LIMIT_MS = 30_000;
const SPEECH_TEXT_CHUNK_LIMIT = 1_800;

function splitSpeechText(markdown: string): string[] {
  const plainText = markdown
    .replace(/```[\s\S]*?```/gu, " code block omitted. ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/gu, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
    .replace(/https?:\/\/\S+/gu, " link omitted. ")
    .replace(/[>*_`#~]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
  const tokens = plainText.match(/\S+\s*/gu) ?? [];
  const chunks: string[] = [];
  let current = "";
  for (const token of tokens) {
    if (current.length + token.length <= SPEECH_TEXT_CHUNK_LIMIT) {
      current += token;
      continue;
    }
    if (current.trim()) chunks.push(current.trim());
    current = "";
    const remaining = Array.from(token);
    while (remaining.join("").length > SPEECH_TEXT_CHUNK_LIMIT) {
      let part = "";
      while (remaining.length && (part + remaining[0]).length <= SPEECH_TEXT_CHUNK_LIMIT) part += remaining.shift();
      if (part) chunks.push(part.trim());
    }
    current = remaining.join("");
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

async function recordingToWav(recording: Blob): Promise<File> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await recording.arrayBuffer());
    if (decoded.duration <= 0 || decoded.duration > SPEECH_INPUT_LIMIT_MS / 1000 + 1) {
      throw new Error("Recordings must be 30 seconds or shorter.");
    }
    const sampleRate = 16_000;
    const frameCount = Math.ceil(decoded.duration * sampleRate);
    const pcm = new Int16Array(frameCount);
    const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index));
    for (let outputIndex = 0; outputIndex < frameCount; outputIndex += 1) {
      const sourcePosition = outputIndex * decoded.sampleRate / sampleRate;
      const sourceIndex = Math.floor(sourcePosition);
      const fraction = sourcePosition - sourceIndex;
      let sample = 0;
      for (const channel of channels) {
        const first = channel[Math.min(sourceIndex, channel.length - 1)] ?? 0;
        const second = channel[Math.min(sourceIndex + 1, channel.length - 1)] ?? first;
        sample += first + (second - first) * fraction;
      }
      sample /= Math.max(1, channels.length);
      const bounded = Math.max(-1, Math.min(1, sample));
      pcm[outputIndex] = bounded < 0 ? bounded * 0x8000 : bounded * 0x7fff;
    }
    const wav = new ArrayBuffer(44 + pcm.byteLength);
    const view = new DataView(wav);
    const writeText = (offset: number, value: string) => {
      for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
    };
    writeText(0, "RIFF");
    view.setUint32(4, 36 + pcm.byteLength, true);
    writeText(8, "WAVE");
    writeText(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(36, "data");
    view.setUint32(40, pcm.byteLength, true);
    new Int16Array(wav, 44).set(pcm);
    return new File([wav], "voice-recording.wav", { type: "audio/wav" });
  } finally {
    await context.close();
  }
}

function downloadRecording(recording: File) {
  const url = URL.createObjectURL(recording);
  const link = document.createElement("a");
  link.href = url;
  link.download = "voice-recording.wav";
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

function languageName(locale: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(locale) || locale;
  } catch {
    return locale;
  }
}

function displayNameFromEmail(email: string): string {
  const localPart = email.split("@", 1)[0]?.split("+", 1)[0] ?? "";
  const words = localPart.replace(/[._-]+/gu, " ").replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/u).filter(Boolean);
  if (words.length === 0) return "there";
  return words.slice(0, 3).map((word) => `${word.slice(0, 1).toLocaleUpperCase()}${word.slice(1)}`).join(" ");
}

const codeKeywords: Record<string, string[]> = {
  bash: ["if", "then", "else", "fi", "for", "do", "done", "function", "export", "case", "esac"],
  c: ["auto", "break", "case", "char", "const", "continue", "default", "do", "double", "else", "enum", "extern", "float", "for", "goto", "if", "int", "long", "return", "short", "signed", "sizeof", "static", "struct", "switch", "typedef", "union", "unsigned", "void", "volatile", "while"],
  cpp: ["auto", "bool", "break", "case", "char", "class", "const", "continue", "default", "delete", "do", "double", "else", "enum", "float", "for", "if", "int", "namespace", "new", "nullptr", "private", "protected", "public", "return", "static", "struct", "switch", "template", "this", "using", "virtual", "void", "while"],
  css: ["@media", "@import", "important", "initial", "inherit", "unset"],
  go: ["break", "case", "chan", "const", "continue", "default", "defer", "else", "fallthrough", "for", "func", "go", "goto", "if", "import", "interface", "map", "package", "range", "return", "select", "struct", "switch", "type", "var"],
  java: ["abstract", "boolean", "break", "byte", "case", "catch", "char", "class", "const", "continue", "default", "do", "double", "else", "enum", "extends", "final", "finally", "float", "for", "if", "implements", "import", "instanceof", "int", "interface", "long", "new", "package", "private", "protected", "public", "return", "static", "super", "switch", "this", "throw", "try", "void", "while"],
  javascript: ["async", "await", "break", "case", "catch", "class", "const", "continue", "default", "delete", "do", "else", "export", "extends", "false", "finally", "for", "function", "if", "import", "in", "instanceof", "let", "new", "null", "of", "return", "static", "super", "switch", "this", "throw", "true", "try", "typeof", "undefined", "var", "void", "while", "yield"],
  json: ["false", "null", "true"],
  python: ["and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "False", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "None", "nonlocal", "not", "or", "pass", "raise", "return", "True", "try", "while", "with", "yield"],
  rust: ["as", "async", "await", "break", "const", "continue", "crate", "else", "enum", "extern", "false", "fn", "for", "if", "impl", "in", "let", "loop", "match", "mod", "move", "mut", "pub", "ref", "return", "self", "Self", "static", "struct", "super", "trait", "true", "type", "unsafe", "use", "where", "while"],
  sql: ["and", "as", "asc", "between", "by", "case", "create", "delete", "desc", "distinct", "drop", "else", "end", "from", "group", "having", "in", "insert", "into", "is", "join", "like", "limit", "not", "null", "on", "or", "order", "select", "set", "table", "then", "update", "values", "when", "where"],
  typescript: ["any", "as", "async", "await", "boolean", "break", "case", "catch", "class", "const", "continue", "default", "delete", "do", "else", "enum", "export", "extends", "false", "finally", "for", "from", "function", "if", "implements", "import", "in", "instanceof", "interface", "let", "new", "null", "of", "private", "protected", "public", "readonly", "return", "static", "string", "super", "switch", "this", "throw", "true", "try", "type", "typeof", "undefined", "var", "void", "while", "yield"],
  yaml: ["false", "no", "null", "true", "yes"],
};

const codeLanguageAliases: Record<string, string> = {
  cjs: "javascript", h: "c", hpp: "cpp", js: "javascript", jsx: "javascript", mjs: "javascript", py: "python", sh: "bash", shell: "bash", ts: "typescript", tsx: "typescript", yml: "yaml",
};

function highlightCode(source: string, language: string): ReactNode[] {
  const normalizedLanguage = codeLanguageAliases[language.toLowerCase()] || language.toLowerCase();
  const keywords = codeKeywords[normalizedLanguage];
  if (!keywords) return [source];
  const keywordPattern = `\\b(?:${keywords.map((keyword) => keyword.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")).join("|")})\\b`;
  const commentPattern = ["python", "bash", "yaml"].includes(normalizedLanguage)
    ? "#[^\\n]*"
    : normalizedLanguage === "sql"
      ? "--[^\\n]*|/\\*[\\s\\S]*?\\*/"
      : "//[^\\n]*|/\\*[\\s\\S]*?\\*/";
  const stringPattern = "\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*'";
  const pattern = new RegExp(`(${commentPattern}|${stringPattern}|${keywordPattern}|\\b\\d+(?:\\.\\d+)?\\b)`, "gu");
  const highlighted: ReactNode[] = [];
  let cursor = 0;
  let tokenIndex = 0;
  for (const match of source.matchAll(pattern)) {
    const token = match[0];
    const start = match.index ?? cursor;
    if (start > cursor) highlighted.push(source.slice(cursor, start));
    const className = token.startsWith("//") || token.startsWith("/*") || token.startsWith("#") || token.startsWith("--")
      ? "syntax-comment"
      : token.startsWith("\"") || token.startsWith("'")
        ? "syntax-string"
        : /^\d/u.test(token) ? "syntax-number" : "syntax-keyword";
    highlighted.push(<span className={className} key={`${start}-${tokenIndex}`}>{token}</span>);
    cursor = start + token.length;
    tokenIndex += 1;
  }
  if (cursor < source.length) highlighted.push(source.slice(cursor));
  return highlighted;
}

function AuthScreen({ onAuth }: { onAuth: (user: User) => void }) {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "forgot") {
        const result = await api.requestPasswordReset(email);
        setMessage(result.message);
      } else {
        const result = mode === "login" ? await api.login(email, password) : await api.register(email, password);
        onAuth(result.user);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark large-mark" aria-hidden="true"><BrandMarkIcon width={20} height={20} /></div>
        <p className="eyebrow">Private workspace</p>
        <h1>{mode === "login" ? "Welcome back" : mode === "register" ? "Create your workspace" : "Reset your password"}</h1>
        <p className="auth-copy">{mode === "forgot" ? "Enter your account email and we’ll send a one-time reset link if it matches an account." : "A personal assistant for the things you want to remember, find, and work through."}</p>
        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="email">Email address</label>
          <input id="email" autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={320} />
          {mode !== "forgot" && <>
            <label htmlFor="password">Password</label>
            <input id="password" autoComplete={mode === "login" ? "current-password" : "new-password"} type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={256} />
            <p className="field-hint">Use at least 12 characters.</p>
          </>}
          {mode === "login" && <p className="auth-forgot"><button className="text-button" type="button" onClick={() => { setMode("forgot"); setPassword(""); setError(""); setMessage(""); }}>Forgot your password?</button></p>}
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          {message && <div className="notice notice-success" role="status">{message}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>
            <span>{busy ? "One moment…" : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}</span>
            <ArrowRightIcon width={16} height={16} />
          </button>
        </form>
        <p className="auth-switch">
          {mode === "register" ? "Already have an account?" : mode === "forgot" ? "Remember your password?" : "New here?"}{" "}
          <button className="text-button" type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); setMessage(""); }}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
        <p className="auth-footnote">Your memories are only saved when you choose to add them.</p>
      </section>
      <div className="auth-footer">Personal AI Workspace <span aria-hidden="true">·</span> built around your data</div>
    </main>
  );
}

export function Workspace() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState("");
  const [section, setSection] = useState<Section>("chat");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [chatAttachments, setChatAttachments] = useState<DocumentFile[]>([]);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [convertingDocumentId, setConvertingDocumentId] = useState("");
  const [attachmentError, setAttachmentError] = useState("");
  const [busy, setBusy] = useState(false);
  const [streamError, setStreamError] = useState("");
  const [retryAvailable, setRetryAvailable] = useState(false);
  const [lastPrompt, setLastPrompt] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [assistantSettings, setAssistantSettings] = useState<AssistantSettings | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [modelError, setModelError] = useState("");
  const [modelSaving, setModelSaving] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [conversationSearch, setConversationSearch] = useState("");
  const [voiceOptions, setVoiceOptions] = useState<SpeechVoiceOptions>({ languages: [], voices: [] });
  const [voiceLoading, setVoiceLoading] = useState(true);
  const [voiceError, setVoiceError] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const [voiceLanguage, setVoiceLanguage] = useState("en-US");
  const [voiceId, setVoiceId] = useState("");
  const [voiceRate, setVoiceRate] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceMode, setVoiceMode] = useState<"dictation" | "conversation">("dictation");
  const [voiceLanguageSearch, setVoiceLanguageSearch] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [liveInterim, setLiveInterim] = useState("");
  const [liveListening, setLiveListening] = useState(false);
  const [voiceHistory, setVoiceHistory] = useState<VoiceHistoryEntry[]>([]);
  const [voiceHistoryOwner, setVoiceHistoryOwner] = useState("");
  const [transcriptBusy, setTranscriptBusy] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const voiceAbortRef = useRef<AbortController | null>(null);
  const skipNextMessagesLoadRef = useRef<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const tailRef = useRef<HTMLDivElement>(null);
  const sessionGenerationRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const discardRecordingRef = useRef(false);
  const recordingTimerRef = useRef<number | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechGenerationRef = useRef(0);
  const recognitionRef = useRef<LiveRecognition | null>(null);
  const liveFinalRef = useRef("");

  const loadConversations = useCallback(async () => {
    const generation = sessionGenerationRef.current;
    const rows = await api.conversations();
    if (generation === sessionGenerationRef.current) setConversations(rows);
    return rows;
  }, []);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("assistant-theme");
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    } catch {
      // Ignore storage access errors in restricted iframes
    }
    api.me().then(setUser).catch((reason: unknown) => {
      if (!(reason instanceof ApiError) || reason.status !== 401) setBootError(reason instanceof Error ? reason.message : "The API could not be reached.");
    }).finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("assistant-theme", theme);
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }, [theme]);

  useEffect(() => {
    if (!user) return;
    const generation = sessionGenerationRef.current;
    loadConversations().then((rows) => {
      if (generation === sessionGenerationRef.current && !activeId && rows.length > 0) setActiveId(rows[0].id);
    }).catch((reason: unknown) => {
      if (generation === sessionGenerationRef.current) setBootError(reason instanceof Error ? reason.message : "Could not load conversations.");
    });
  }, [user, loadConversations, activeId]);

  useEffect(() => {
    if (!user) {
      setAssistantSettings(null);
      setAvailableModels([]);
      setModelError("");
      return;
    }
    let cancelled = false;
    Promise.all([api.settings(), api.models()]).then(async ([settings, { models }]) => {
      if (cancelled) return;
      setAvailableModels(models);
      setModelError("");
      if (models.length && !models.includes(settings.model_id || "")) {
        try {
          settings = await api.saveSettings({ ...settings, model_id: models[0] });
        } catch (reason) {
          if (!cancelled) setModelError(reason instanceof Error ? `Could not auto-select an available model: ${reason.message}` : "Could not auto-select an available model.");
        }
      }
      if (!cancelled) setAssistantSettings(settings);
    }).catch((reason: unknown) => {
      if (!cancelled) setModelError(reason instanceof Error ? reason.message : "Could not load available models.");
    });
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    setVoiceHistoryOwner("");
    if (!user) { setVoiceHistory([]); return; }
    try {
      const stored = window.localStorage.getItem(`assistant-voice-history:${user.id}`);
      setVoiceHistory(stored ? (JSON.parse(stored) as VoiceHistoryEntry[]).slice(0, 50) : []);
    } catch { setVoiceHistory([]); }
    setVoiceHistoryOwner(user.id);
  }, [user]);

  useEffect(() => {
    if (!user || voiceHistoryOwner !== user.id) return;
    try {
      window.localStorage.setItem(`assistant-voice-history:${user.id}`, JSON.stringify(voiceHistory.slice(0, 50)));
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }, [user, voiceHistory, voiceHistoryOwner]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!user) {
      setVoiceOptions({ languages: [], voices: [] });
      setVoiceLoading(false);
      return;
    }
    let cancelled = false;
    setVoiceLoading(true);
    setVoiceError("");
    api.speechVoices().then((options) => {
      if (cancelled) return;
      setVoiceOptions(options);
      setVoiceLanguage((current) => options.languages.includes(current) ? current : options.languages[0] || "en-US");
      setVoiceId((current) => options.voices.some((voice) => voice.id === current)
        ? current
        : options.voices.find((voice) => voice.language === options.languages[0])?.id || options.voices[0]?.id || "");
    }).catch((reason: unknown) => {
      if (!cancelled) setVoiceError(reason instanceof Error ? reason.message : "NVIDIA voices could not be loaded.");
    }).finally(() => {
      if (!cancelled) setVoiceLoading(false);
    });
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => () => {
    speechGenerationRef.current += 1;
    if (recordingTimerRef.current !== null) window.clearTimeout(recordingTimerRef.current);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    for (const track of mediaStreamRef.current?.getTracks() ?? []) track.stop();
    audioPlayerRef.current?.pause();
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
  }, []);

  useEffect(() => {
    if (!activeId || section !== "chat") return;
    if (skipNextMessagesLoadRef.current === activeId) {
      skipNextMessagesLoadRef.current = null;
      return;
    }
    let cancelled = false;
    setMessages([]);
    setStreamError("");
    setRetryAvailable(false);
    api.messages(activeId).then((rows) => {
      if (!cancelled) setMessages(rows);
    }).catch((reason: unknown) => {
      if (!cancelled) setStreamError(reason instanceof Error ? reason.message : "Could not load this conversation.");
    });
    return () => { cancelled = true; };
  }, [activeId, section]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Keep the latest streamed output visible as messages and request state change.
  useEffect(() => {
    tailRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => {
    if (renamingId) renameInputRef.current?.focus();
  }, [renamingId]);

  function handleAuth(authenticatedUser: User) {
    sessionGenerationRef.current += 1;
    setUser(authenticatedUser);
    setBootError("");
  }

  function cancelVoiceActivity() {
    if (recordingTimerRef.current !== null) window.clearTimeout(recordingTimerRef.current);
    recordingTimerRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    for (const track of mediaStreamRef.current?.getTracks() ?? []) track.stop();
    mediaStreamRef.current = null;
    recordedChunksRef.current = [];
    setIsRecording(false);
    setIsTranscribing(false);
    speechGenerationRef.current += 1;
    audioPlayerRef.current?.pause();
    audioPlayerRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setSpeakingId(null);
  }

  async function toggleVoiceRecording() {
    if (isRecording) {
      recorderRef.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceError(window.isSecureContext ? "Microphone recording is unavailable in this browser. Try an updated Chrome or Edge." : "Microphone access requires HTTPS or localhost. Open the app at http://127.0.0.1 or use HTTPS.");
      return;
    }
    setVoiceError("");
    setVoiceStatus("");
    try {
      // Leave device selection to the browser; strict audio constraints can reject valid mics.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const supportedType = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = supportedType ? new MediaRecorder(stream, { mimeType: supportedType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      recordedChunksRef.current = [];
      const recordingGeneration = sessionGenerationRef.current;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordedChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        for (const track of stream.getTracks()) track.stop();
        mediaStreamRef.current = null;
        recorderRef.current = null;
        setIsRecording(false);
        setVoiceError("The microphone recording failed. Check browser microphone access and try again.");
      };
      recorder.onstop = () => {
        if (recordingTimerRef.current !== null) window.clearTimeout(recordingTimerRef.current);
        recordingTimerRef.current = null;
        for (const track of stream.getTracks()) track.stop();
        mediaStreamRef.current = null;
        recorderRef.current = null;
        setIsRecording(false);
        if (discardRecordingRef.current) {
          discardRecordingRef.current = false;
          recordedChunksRef.current = [];
          setIsTranscribing(false);
          return;
        }
        if (recordingGeneration !== sessionGenerationRef.current) return;
        const recording = new Blob(recordedChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        recordedChunksRef.current = [];
        if (recording.size === 0) {
          setVoiceError("No audio was captured. Allow microphone access and try again.");
          return;
        }
        setIsTranscribing(true);
        setVoiceStatus("Converting audio and detecting its language…");
        void (async () => {
          try {
            const wavFile = await recordingToWav(recording);
            downloadRecording(wavFile);
            const controller = new AbortController();
            voiceAbortRef.current = controller;
            const result = await api.transcribeAudio(wavFile, controller.signal);
            if (recordingGeneration !== sessionGenerationRef.current) return;
            const transcript = result.text.trim();
            if (!transcript) throw new Error("No speech was recognized. Try speaking a little closer to the microphone.");
            let polishedTranscript = transcript;
            let cleanupUnavailable = false;
            try {
              const cleaned = await api.cleanTranscript(transcript, controller.signal);
              polishedTranscript = cleaned.text.trim() || transcript;
            } catch {
              if (controller.signal.aborted) return;
              cleanupUnavailable = true;
            }
            if (voiceMode === "conversation") {
              setVoiceStatus("Heard you. Sending your question to the assistant…");
              await submitMessage(polishedTranscript);
              return;
            }
            setLiveTranscript(polishedTranscript);
            saveVoiceTranscript(polishedTranscript);
            setDraft((current) => current ? `${current}${/\s$/u.test(current) ? "" : " "}${polishedTranscript}` : polishedTranscript);
            if (voiceMode === "dictation") setSection("chat");
            setVoiceStatus(cleanupUnavailable ? "Transcript added. Grammar cleanup was unavailable; review it before sending." : "Transcript corrected for grammar and punctuation. Review it before sending.");
            setVoiceError("");
          } catch (reason) {
            if (voiceAbortRef.current?.signal.aborted) return;
            if (recordingGeneration === sessionGenerationRef.current) {
              setVoiceError(reason instanceof Error ? reason.message : "Could not transcribe this recording.");
              setVoiceStatus("");
            }
          } finally {
            voiceAbortRef.current = null;
            if (recordingGeneration === sessionGenerationRef.current) setIsTranscribing(false);
          }
        })();
      };
      recorder.start(250);
      setIsRecording(true);
      setVoiceStatus("Recording… Stop when you’re ready. Recordings are limited to 30 seconds.");
      recordingTimerRef.current = window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, SPEECH_INPUT_LIMIT_MS);
    } catch (reason) {
      for (const track of mediaStreamRef.current?.getTracks() ?? []) track.stop();
      mediaStreamRef.current = null;
      setIsRecording(false);
      const errorName = reason instanceof DOMException ? reason.name : "";
      const message = errorName === "NotAllowedError" || errorName === "SecurityError"
        ? `Microphone permission is blocked for ${window.location.host}. Allow Microphone in the browser site settings, then reload.`
        : errorName === "NotFoundError" || errorName === "DevicesNotFoundError"
          ? "No microphone was found. Connect or enable a microphone, then try again."
          : errorName === "NotReadableError" || errorName === "TrackStartError"
            ? "The microphone is busy or unavailable. Close other apps using it and try again."
            : errorName === "OverconstrainedError"
              ? "The selected microphone does not support the requested audio settings. Choose another microphone in browser settings."
              : !window.isSecureContext
                ? "Microphone access requires HTTPS or localhost. Open the app at http://127.0.0.1 or use HTTPS."
                : "Could not start the microphone. Check browser permission, device connection, and operating-system microphone privacy settings.";
      setVoiceError(message);
    }
  }

  function stopSpeech() {
    speechGenerationRef.current += 1;
    audioPlayerRef.current?.pause();
    audioPlayerRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    setSpeakingId(null);
    setVoiceStatus("Speech stopped.");
  }

  function saveVoiceTranscript(text: string) {
    const cleaned = text.trim();
    if (!cleaned) return;
    setVoiceHistory((items) => [{ id: crypto.randomUUID(), text: cleaned, createdAt: new Date().toISOString() }, ...items].slice(0, 50));
  }

  async function cleanCurrentTranscript() {
    const text = liveTranscript.trim();
    if (!text || transcriptBusy) return;
    setTranscriptBusy(true);
    setVoiceError("");
    try {
      const result = await api.cleanTranscript(text);
      const cleaned = result.text.trim() || text;
      setLiveTranscript(cleaned);
      saveVoiceTranscript(cleaned);
      setVoiceStatus("Transcript cleaned and saved to voice history.");
    } catch (reason) {
      setVoiceError(reason instanceof Error ? reason.message : "Could not clean this transcript.");
    } finally { setTranscriptBusy(false); }
  }

  async function copyVoiceText(text: string) {
    try { await navigator.clipboard.writeText(text); setVoiceStatus("Transcript copied."); }
    catch { setVoiceError("Clipboard access is unavailable. Select and copy the transcript manually."); }
  }

  function listenToVoiceText(text: string) {
    const message: Message = { id: crypto.randomUUID(), role: "assistant", content: text, sources: [], created_at: new Date().toISOString() };
    void speakMessage(message);
  }

  function stopVoiceAssistant() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setLiveListening(false);
    voiceAbortRef.current?.abort();
    voiceAbortRef.current = null;
    if (recorderRef.current?.state === "recording") {
      discardRecordingRef.current = true;
      recorderRef.current.stop();
    }
    window.speechSynthesis?.cancel();
    stopSpeech();
    setIsTranscribing(false);
    setVoiceError("");
    setVoiceStatus("Voice assistant stopped.");
  }

  function startLiveTranscription() {
    const Recognition = (window as RecognitionWindow).SpeechRecognition || (window as RecognitionWindow).webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError("Live transcription is not supported by this browser. Use Chrome or Edge, or use Record voice for NVIDIA transcription.");
      return;
    }
    setVoiceError("");
    liveFinalRef.current = "";
    setLiveTranscript("");
    setLiveInterim("");
    const recognition = new Recognition();
    recognition.lang = voiceLanguage || navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) liveFinalRef.current += `${result[0].transcript} `;
        else interim += result[0].transcript;
      }
      setLiveTranscript(liveFinalRef.current.trim());
      setLiveInterim(interim);
    };
    recognition.onerror = (event) => {
      if (event.error === "network") {
        recognition.onend = null;
        recognitionRef.current = null;
        try { recognition.abort(); } catch { /* recognition may already have ended */ }
        setLiveListening(false);
        setVoiceError("");
        setVoiceStatus("Browser live transcription is unavailable here. Switching to NVIDIA recording; stop the recording when you finish speaking.");
        void toggleVoiceRecording();
        return;
      } else if (event.error === "not-allowed") {
        setVoiceError("Microphone access was denied. Allow microphone access for this site, then try again.");
      } else {
        setVoiceError(`Live transcription stopped (${event.error}). Use Record, then transcribe to continue.`);
      }
      setLiveListening(false);
    };
    recognition.onend = () => {
      setLiveListening(false);
      recognitionRef.current = null;
      const transcript = liveFinalRef.current.trim();
      if (!transcript) return;
      setVoiceStatus("Polishing transcript grammar…");
      const controller = new AbortController();
      voiceAbortRef.current = controller;
      void api.cleanTranscript(transcript, controller.signal).then(({ text }) => {
        const polished = text.trim() || transcript;
        setLiveTranscript(polished);
        saveVoiceTranscript(polished);
        if (voiceMode === "conversation") {
          setVoiceStatus("Transcript ready. Sending to your assistant…");
          void submitMessage(polished);
        } else {
          setDraft(polished);
          setVoiceStatus("Live transcript corrected. Review and edit before sending.");
        }
      }).catch(() => {
        setLiveTranscript(transcript);
        saveVoiceTranscript(transcript);
        if (voiceMode === "conversation") void submitMessage(transcript);
        else setDraft(transcript);
        setVoiceStatus("Transcript ready; grammar cleanup was unavailable.");
      }).finally(() => { voiceAbortRef.current = null; });
    };
    recognitionRef.current = recognition;
    try { recognition.start(); setLiveListening(true); setVoiceStatus("Listening and transcribing live…"); }
    catch { recognitionRef.current = null; setVoiceError("Could not start live transcription. Stop any active recording and try again."); }
  }

  async function speakMessage(message: Message) {
    if (!voiceId || !voiceLanguage) {
      setVoiceError("Select an available NVIDIA voice before playing speech.");
      return;
    }
    const chunks = splitSpeechText(message.content);
    if (chunks.length === 0) return;
    stopSpeech();
    const generation = speechGenerationRef.current;
    setVoiceError("");
    setVoiceStatus("Preparing spoken reply…");
    setSpeakingId(message.id);
    try {
      for (const chunk of chunks) {
        const wav = await api.synthesizeSpeech(chunk, voiceLanguage, voiceId);
        if (generation !== speechGenerationRef.current) return;
        const objectUrl = URL.createObjectURL(wav);
        audioUrlRef.current = objectUrl;
        const player = new Audio(objectUrl);
        player.playbackRate = voiceRate;
        audioPlayerRef.current = player;
        await new Promise<void>((resolve, reject) => {
          let finished = false;
          const finish = () => {
            if (finished) return;
            finished = true;
            player.onended = null;
            player.onpause = null;
            player.onerror = null;
            if (audioPlayerRef.current === player) audioPlayerRef.current = null;
            if (audioUrlRef.current === objectUrl) {
              audioUrlRef.current = null;
              URL.revokeObjectURL(objectUrl);
            }
            resolve();
          };
          player.onended = finish;
          player.onpause = finish;
          player.onerror = () => {
            finish();
            reject(new Error("The browser could not play the generated audio."));
          };
          player.play().catch((reason: unknown) => {
            finish();
            reject(reason instanceof Error ? reason : new Error("The browser blocked audio playback. Press Listen to try again."));
          });
        });
        if (generation !== speechGenerationRef.current) return;
      }
      setVoiceStatus("Spoken reply finished.");
    } catch (reason) {
      if (generation === speechGenerationRef.current) {
        setVoiceError(reason instanceof Error ? reason.message : "Could not play this spoken reply.");
        setVoiceStatus("");
      }
    } finally {
      if (generation === speechGenerationRef.current) setSpeakingId(null);
    }
  }

  async function signOut() {
    sessionGenerationRef.current += 1;
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    cancelVoiceActivity();
    setBooting(true);
    setUser(null);
    setConversations([]);
    setMessages([]);
    setActiveId(null);
    setBusy(false);
    try { await api.logout(); } catch { /* Expired sessions are cleared locally as well. */ }
    finally { setBooting(false); }
  }

  function handleAccountDeleted() {
    sessionGenerationRef.current += 1;
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    cancelVoiceActivity();
    setUser(null);
    setBootError("");
    setConversations([]);
    setMessages([]);
    setActiveId(null);
    setBusy(false);
    setBooting(false);
  }

  async function startNewConversation() {
    const generation = sessionGenerationRef.current;
    try {
      const conversation = await api.createConversation();
      if (generation !== sessionGenerationRef.current) return;
      setConversations((current) => [conversation, ...current]);
      setActiveId(conversation.id);
      setMessages([]);
      setSection("chat");
      setMobileNavOpen(false);
      setStreamError("");
      setRetryAvailable(false);
    } catch (reason) {
      if (generation !== sessionGenerationRef.current) return;
      setStreamError(reason instanceof Error ? reason.message : "Could not create a conversation.");
      setRetryAvailable(false);
      setSection("chat");
      setMobileNavOpen(false);
    }
  }

  function streamHandlers(generation: number, assistantMessageId: string) {
    return {
      onDelta: (text: string) => {
        if (generation === sessionGenerationRef.current) setMessages((current) => current.map((item) => item.id === assistantMessageId ? { ...item, content: item.content + text } : item));
      },
      onSources: (sources: Source[]) => {
        if (generation === sessionGenerationRef.current) setMessages((current) => current.map((item) => item.id === assistantMessageId ? { ...item, sources } : item));
      },
      onError: (message: string) => {
        if (generation !== sessionGenerationRef.current) return;
        setStreamError(message);
        setRetryAvailable(true);
        setMessages((current) => current.filter((item) => item.id !== assistantMessageId));
      },
    };
  }

  function stopGeneration() {
    streamAbortRef.current?.abort();
  }

  async function submitMessage(content = draft) {
    const messageText = content.trim();
    const clean = chatAttachments.length
      ? [messageText, `Please use these uploaded workspace documents as context: ${chatAttachments.map((file) => file.filename).join(", ")}.`].filter(Boolean).join("\n\n")
      : messageText;
    if (!clean || busy) return;
    setDraft("");
    if (composerRef.current) composerRef.current.style.height = "auto";
    setBusy(true);
    setStreamError("");
    setRetryAvailable(false);
    setLastPrompt(clean);
    setChatAttachments([]);
    const generation = sessionGenerationRef.current;
    const controller = new AbortController();
    streamAbortRef.current = controller;
    let conversationId = activeId;
    let assistantMessageId: string | null = null;
    try {
      if (!conversationId) {
        const created = await api.createConversation();
        if (generation !== sessionGenerationRef.current) return;
        conversationId = created.id;
        skipNextMessagesLoadRef.current = created.id;
        setActiveId(created.id);
        setConversations((current) => [created, ...current]);
      }
      const now = new Date().toISOString();
      const userMessage: Message = { id: crypto.randomUUID(), role: "user", content: clean, sources: [], created_at: now };
      assistantMessageId = crypto.randomUUID();
      const assistantMessage: Message = { id: assistantMessageId, role: "assistant", content: "", sources: [], created_at: now };
      setMessages((current) => [...current, userMessage, assistantMessage]);
      await streamMessage(conversationId, clean, streamHandlers(generation, assistantMessageId), { signal: controller.signal, documentIds: chatAttachments.map((file) => file.id) });
      if (generation !== sessionGenerationRef.current) return;
      if (voiceMode === "conversation" && !controller.signal.aborted) {
        const latest = await api.messages(conversationId);
        if (generation === sessionGenerationRef.current) {
          setMessages(latest);
          const reply = [...latest].reverse().find((message) => message.role === "assistant" && message.content.trim());
          if (reply) void speakMessage(reply);
        }
      }
      try {
        await loadConversations();
      } catch (reason) {
        setStreamError(reason instanceof Error ? reason.message : "Could not refresh conversations.");
        setRetryAvailable(false);
      }
    } catch (reason) {
      if (generation !== sessionGenerationRef.current) return;
      setStreamError(controller.signal.aborted ? "Generation stopped. You can regenerate the response." : reason instanceof Error ? reason.message : "Could not send this message.");
      setRetryAvailable(true);
      if (assistantMessageId) {
        setMessages((current) => current.filter((item) => item.id !== assistantMessageId));
      }
    } finally {
      if (streamAbortRef.current === controller) streamAbortRef.current = null;
      if (generation === sessionGenerationRef.current) setBusy(false);
    }
  }

  async function uploadChatAttachment(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setAttachmentError("");
    if (!/\.(txt|md|csv|pdf|docx|xlsx|pptx|png|jpe?g|webp|tiff?|bmp)$/iu.test(file.name)) {
      setAttachmentError("Supported formats: TXT, Markdown, CSV, PDF, DOCX, XLSX, PPTX, PNG, JPG, WEBP, TIFF, and BMP.");
      return;
    }
    setUploadingAttachment(true);
    try {
      const saved = await api.uploadDocument(file);
      setChatAttachments((current) => current.some((item) => item.id === saved.id) ? current : [...current, saved]);
    } catch (reason) {
      setAttachmentError(reason instanceof Error ? reason.message : "Could not upload this document.");
    } finally {
      setUploadingAttachment(false);
    }
  }

  async function downloadConvertedDocument(file: DocumentFile) {
    setConvertingDocumentId(file.id);
    setAttachmentError("");
    try {
      const blob = await api.convertDocumentToDocx(file.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${file.filename.replace(/\.[^.]+$/u, "")}-formatted.docx`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch (reason) {
      setAttachmentError(reason instanceof Error ? reason.message : "Could not convert this document.");
    } finally {
      setConvertingDocumentId("");
    }
  }

  async function regenerateLastResponse(sourceMessages: Message[] = messages) {
    if (busy || !activeId) return;
    const latest = sourceMessages.at(-1);
    const lastUserMessage = [...sourceMessages].reverse().find((message) => message.role === "user");
    if (!lastUserMessage || (latest?.role !== "assistant" && latest?.role !== "user")) return;
    const conversationId = activeId;
    const prompt = lastUserMessage.content;
    const generation = sessionGenerationRef.current;
    const controller = new AbortController();
    const assistantMessageId = crypto.randomUUID();
    const optimisticAssistant: Message = { id: assistantMessageId, role: "assistant", content: "", sources: [], created_at: new Date().toISOString() };
    const baseMessages = latest.role === "assistant" ? sourceMessages.slice(0, -1) : sourceMessages;
    setMessages([...baseMessages, optimisticAssistant]);
    setLastPrompt(prompt);
    setBusy(true);
    setStreamError("");
    setRetryAvailable(false);
    streamAbortRef.current = controller;
    try {
      await streamMessage(conversationId, prompt, streamHandlers(generation, assistantMessageId), { signal: controller.signal, regenerate: true, documentIds: lastUserMessage.sources.map((source) => source.document_id) });
      if (generation === sessionGenerationRef.current) await loadConversations();
    } catch (reason) {
      if (generation !== sessionGenerationRef.current) return;
      setStreamError(controller.signal.aborted ? "Generation stopped. You can regenerate the response." : reason instanceof Error ? reason.message : "Could not regenerate this response.");
      setRetryAvailable(true);
      setMessages((current) => current.filter((item) => item.id !== assistantMessageId));
    } finally {
      if (streamAbortRef.current === controller) streamAbortRef.current = null;
      if (generation === sessionGenerationRef.current) setBusy(false);
    }
  }

  async function retryLastResponse() {
    if (busy || !lastPrompt.trim()) return;
    if (!activeId) {
      await submitMessage(lastPrompt);
      return;
    }
    try {
      const currentMessages = await api.messages(activeId);
      const latestUser = [...currentMessages].reverse().find((message) => message.role === "user");
      setMessages(currentMessages);
      if (latestUser?.content === lastPrompt) {
        await regenerateLastResponse(currentMessages);
      } else {
        await submitMessage(lastPrompt);
      }
    } catch (reason) {
      setStreamError(reason instanceof Error ? reason.message : "Could not load the conversation to retry.");
      setRetryAvailable(false);
    }
  }

  async function changeModel(modelId: string) {
    if (!assistantSettings || modelSaving) return;
    setModelSaving(true);
    setModelError("");
    try {
      const updated = await api.saveSettings({ ...assistantSettings, model_id: modelId || null });
      setAssistantSettings(updated);
    } catch (reason) {
      setModelError(reason instanceof Error ? reason.message : "Could not change the assistant model.");
    } finally {
      setModelSaving(false);
    }
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitMessage();
    }
  }

  function updateDraft(value: string, textarea: HTMLTextAreaElement) {
    setDraft(value);
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 176)}px`;
  }

  async function saveRename(id: string) {
    const generation = sessionGenerationRef.current;
    const title = renameValue.trim();
    if (!title) return;
    try {
      const updated = await api.renameConversation(id, title);
      if (generation !== sessionGenerationRef.current) return;
      setConversations((rows) => rows.map((row) => row.id === id ? updated : row));
      setRenamingId(null);
    } catch (reason) {
      if (generation !== sessionGenerationRef.current) return;
      setStreamError(reason instanceof Error ? reason.message : "Could not rename conversation.");
      setRetryAvailable(false);
    }
  }

  async function deleteConversation(id: string) {
    if (!window.confirm("Delete this conversation and its messages?")) return;
    const generation = sessionGenerationRef.current;
    try {
      await api.deleteConversation(id);
      if (generation !== sessionGenerationRef.current) return;
      const remaining = conversations.filter((row) => row.id !== id);
      setConversations(remaining);
      if (activeId === id) {
        setActiveId(remaining[0]?.id ?? null);
        setMessages([]);
      }
    } catch (reason) {
      if (generation !== sessionGenerationRef.current) return;
      setStreamError(reason instanceof Error ? reason.message : "Could not delete conversation.");
      setRetryAvailable(false);
    }
  }

  if (booting) return <div className="full-screen-state" aria-busy="true"><div className="workspace-skeleton" aria-hidden="true"><span /><span /><span /></div><span>Opening your workspace…</span></div>;
  if (!user) {
    return <>
      {bootError && <div className="api-banner" role="alert"><strong>API connection issue:</strong> {bootError} <button type="button" className="text-button" onClick={() => location.reload()}>Retry</button></div>}
      <AuthScreen onAuth={handleAuth} />
    </>;
  }

  const activeConversation = conversations.find((row) => row.id === activeId);
  const voicesForLanguage = voiceOptions.voices.filter((voice) => voice.language.toLowerCase() === voiceLanguage.toLowerCase());
  const filteredConversations = conversations.filter((conversation) => conversation.title.toLocaleLowerCase().includes(conversationSearch.trim().toLocaleLowerCase()));
  const modelChoices = [...new Set([...availableModels, assistantSettings?.model_id].filter((model): model is string => Boolean(model)))];

  return (
    <div className={`workspace ${sidebarCollapsed ? "sidebar-collapsed" : ""} ${mobileNavOpen ? "mobile-nav-open" : ""}`} data-theme={theme}>
      {mobileNavOpen && <button type="button" className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? "is-open" : ""}`} id="workspace-sidebar" aria-label="Main navigation">
        <div className="sidebar-topline">
          <div className="sidebar-brand">
            <span className="brand-mark" aria-hidden="true"><BrandMarkIcon width={16} height={16} /></span>
            <div><strong>Personal AI</strong></div>
          </div>
          <button type="button" className="sidebar-toggle" onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <PanelCollapseIcon width={16} height={16} />
          </button>
          <button type="button" className="sidebar-close" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation">
            <CloseIcon width={16} height={16} />
          </button>
        </div>
        <button type="button" className="button button-new" onClick={() => void startNewConversation()} disabled={busy}>
          <PlusIcon width={16} height={16} />
          <span className="button-new-label">New chat</span>
        </button>
        <label className="conversation-search">
          <SearchIcon width={15} height={15} />
          <input value={conversationSearch} onChange={(event) => setConversationSearch(event.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
        </label>
        <nav className="side-nav" aria-label="Workspace">
          <p className="side-label">Workspace</p>
          {navItems.filter((item) => item.id !== "settings").map((item) => (
            <button type="button" key={item.id} className={`nav-item ${section === item.id ? "active" : ""}`} onClick={() => { setSection(item.id); setMobileNavOpen(false); }} disabled={busy} aria-label={item.label} title={item.label}>
              <span className="nav-icon" aria-hidden="true">{renderNavIcon(item.id)}</span><span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="conversation-list">
          <div className="recent-heading"><p className="side-label">Recent chats</p><span>{filteredConversations.length}</span></div>
          {conversations.length === 0 && <p className="empty-sidebar">Your conversations will appear here.</p>}
          {conversations.length > 0 && filteredConversations.length === 0 && <p className="empty-sidebar">No chats match that search.</p>}
          {filteredConversations.map((conversation) => (
            <div key={conversation.id} className={`conversation-row ${activeId === conversation.id ? "selected" : ""}`}>
              {renamingId === conversation.id ? (
                <form className="rename-form" onSubmit={(event) => { event.preventDefault(); void saveRename(conversation.id); }}>
                  <input ref={renameInputRef} aria-label="Conversation title" value={renameValue} maxLength={160} onChange={(event) => setRenameValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setRenamingId(null); }} />
                </form>
              ) : <button type="button" className="conversation-select" disabled={busy} onClick={() => { setActiveId(conversation.id); setSection("chat"); setMobileNavOpen(false); }}>
                <span className="conversation-title">{conversation.title}</span><span className="conversation-date">{formatDate(conversation.updated_at)}</span>
              </button>}
              <div className="row-actions">
                <button type="button" title="Rename conversation" aria-label={`Rename ${conversation.title}`} disabled={busy} onClick={() => { setRenameValue(conversation.title); setRenamingId(conversation.id); }}>
                  <EditIcon width={13} height={13} />
                </button>
                <button type="button" title="Delete conversation" aria-label={`Delete ${conversation.title}`} disabled={busy} onClick={() => void deleteConversation(conversation.id)}>
                  <CloseIcon width={14} height={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <button type="button" className={`nav-item sidebar-settings ${section === "settings" ? "active" : ""}`} onClick={() => { setSection("settings"); setMobileNavOpen(false); }} disabled={busy} aria-label="Settings and tools">
            <span className="nav-icon" aria-hidden="true"><SettingsIcon width={16} height={16} /></span><span className="nav-label">Settings &amp; tools</span>
          </button>
          <div className="user-card">
            <div className="avatar">{user.email.slice(0, 1).toUpperCase()}</div>
            <div className="user-email" title={user.email}>{user.email}</div>
            <button type="button" className="icon-button" aria-label="Sign out" title="Sign out" onClick={() => void signOut()}>
              <LogoutIcon width={15} height={15} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-column">
        <header className="topbar">
          <div className="topbar-leading">
            <button type="button" className="mobile-menu-button" onClick={() => setMobileNavOpen(true)} aria-label="Open chat history and navigation" aria-expanded={mobileNavOpen} aria-controls="workspace-sidebar">
              <MenuIcon width={17} height={17} />
            </button>
            <button type="button" className="desktop-menu-button" onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!sidebarCollapsed}>
              <PanelCollapseIcon width={16} height={16} />
            </button>
            <div className="breadcrumb"><span>Personal AI</span><b aria-hidden="true">/</b><strong>{navItems.find((item) => item.id === section)?.label}</strong></div>
          </div>
          <div className="header-controls">
            {section === "chat" && (
              <label className="model-picker">
                <span>Model</span>
                <select value={assistantSettings?.model_id ?? ""} disabled={!assistantSettings || modelSaving || modelChoices.length === 0} onChange={(event) => void changeModel(event.target.value)} aria-label="Assistant model" title={modelError || "Choose an available assistant model"}>
                  {modelChoices.length === 0 && <option value="">{modelError ? "Model unavailable" : "Loading models…"}</option>}
                  {modelChoices.map((model) => <option value={model} key={model}>{model}</option>)}
                </select>
              </label>
            )}
            <span className={`connection-status ${busy ? "is-generating" : ""}`} title={busy ? "The assistant is generating a response" : "Your authenticated API session is ready"}>
              <i aria-hidden="true" /> <span>{busy ? "Generating" : "Session ready"}</span>
            </span>
            <button type="button" className="theme-button" onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`} title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>
              {theme === "light" ? <MoonIcon width={16} height={16} /> : <SunIcon width={16} height={16} />}
            </button>
          </div>
        </header>

        {section === "chat" && <section className="chat-page" aria-label="Conversation">
          <div className="chat-heading">
            <div>
              <p className="eyebrow">{messages.length === 0 ? `Welcome back, ${displayNameFromEmail(user.email)}` : "Active conversation"}</p>
              <h1>{messages.length === 0 ? "How can I help you today?" : activeConversation?.title || "Your conversation"}</h1>
            </div>
            <span className="chat-heading-note">{messages.length === 0 ? "Private workspace" : `${messages.length} ${messages.length === 1 ? "message" : "messages"}`}</span>
          </div>
          <div className={`message-scroller ${messages.length === 0 ? "empty" : ""}`} role="log" aria-live="polite" aria-label="Conversation messages">
            {messages.length === 0 ? <div className="welcome-panel">
              <div className="welcome-orbit" aria-hidden="true"><BrandMarkIcon width={22} height={22} /></div>
              <h2>A focused space for your best thinking</h2>
              <p>Start with a template below or ask anything about your notes and documents.</p>
              <div className="suggestion-grid">
                {[
                  { icon: <EditIcon width={16} height={16} />, title: "Write & create", copy: "Shape a draft, plan, or idea", prompt: "Help me develop an idea into a clear, polished piece of writing." },
                  { icon: <CodeIcon width={16} height={16} />, title: "Code & debug", copy: "Solve a technical problem", prompt: "Help me debug a coding problem. Ask for the relevant code and error if needed." },
                  { icon: <ChartIcon width={16} height={16} />, title: "Analyze data", copy: "Find patterns and explain them", prompt: "Help me analyze a dataset. Tell me what format or information you need." },
                  { icon: <BookIcon width={16} height={16} />, title: "Learn something new", copy: "Make a tricky topic simple", prompt: "Teach me a topic clearly, starting with a simple explanation and a practical example." },
                ].map((suggestion) => (
                  <button type="button" key={suggestion.title} onClick={() => void submitMessage(suggestion.prompt)}>
                    <span className="suggestion-icon" aria-hidden="true">{suggestion.icon}</span>
                    <strong>{suggestion.title}</strong>
                    <small>{suggestion.copy}</small>
                    <span className="suggestion-arrow" aria-hidden="true"><ArrowRightIcon width={14} height={14} /></span>
                  </button>
                ))}
              </div>
            </div> : messages.map((message, index) => <MessageBubble
              key={message.id}
              message={message}
              isSpeaking={speakingId === message.id}
              onListen={() => void speakMessage(message)}
              onStop={stopSpeech}
              canRegenerate={!busy && message.role === "assistant" && index === messages.length - 1 && messages[index - 1]?.role === "user"}
              onRegenerate={() => void regenerateLastResponse()}
            />)}
            {busy && messages[messages.length - 1]?.content === "" && <div className="typing-row"><div className="assistant-avatar" aria-hidden="true"><BrandMarkIcon width={14} height={14} /></div><span className="typing-dots"><i /><i /><i /></span><span>Thinking</span></div>}
            <div ref={tailRef} />
          </div>
          <div className="composer-wrap">
            {streamError && <div className="notice notice-error chat-error" role="alert"><span>{streamError}</span>{retryAvailable && <button type="button" className="button button-retry" onClick={() => void retryLastResponse()}>Retry</button>}</div>}
            <div className="voice-controls">
              <button type="button" className="text-button" onClick={() => setSection("voice")}>Open Voice assistant →</button>
              <label className="voice-mode-picker">Voice mode<select value={voiceMode} disabled={busy || isRecording || isTranscribing} onChange={(event) => setVoiceMode(event.target.value as "dictation" | "conversation")}><option value="dictation">Dictation · transcribe to text</option><option value="conversation">Conversation · ask and hear reply</option></select></label>
              <button type="button" className={`button voice-record-button ${isRecording ? "recording" : ""}`} onClick={() => void toggleVoiceRecording()} disabled={busy || isTranscribing || voiceLoading} aria-pressed={isRecording}>
                {isRecording ? <StopIcon width={13} height={13} /> : <VoiceIcon width={14} height={14} />}
                <span>{isRecording ? "Stop recording" : isTranscribing ? "Transcribing…" : "Record voice"}</span>
              </button>
              <details className="voice-options">
                <summary>Voice reply settings</summary>
                <fieldset className="voice-toolbar">
                  <legend className="visually-hidden">Spoken reply controls</legend>
                  <label htmlFor="reply-language">Language</label>
                  <select id="reply-language" value={voiceLanguage} disabled={voiceLoading || voiceOptions.languages.length === 0} onChange={(event) => {
                    const language = event.target.value;
                    setVoiceLanguage(language);
                    setVoiceId(voiceOptions.voices.find((voice) => voice.language.toLowerCase() === language.toLowerCase())?.id || "");
                  }}>
                    {voiceOptions.languages.length === 0 && <option value="en-US">No NVIDIA voices</option>}
                    {voiceOptions.languages.map((language) => <option value={language} key={language}>{languageName(language)} ({language})</option>)}
                  </select>
                  <label htmlFor="reply-voice">Voice</label>
                  <select id="reply-voice" value={voiceId} disabled={voiceLoading || voicesForLanguage.length === 0} onChange={(event) => setVoiceId(event.target.value)}>
                    {voicesForLanguage.length === 0 && <option value="">No voices available</option>}
                    {voicesForLanguage.map((voice) => <option value={voice.id} key={voice.id}>{voice.label}</option>)}
                  </select>
                  <label htmlFor="reply-speed">Speed</label>
                  <select id="reply-speed" value={voiceRate} onChange={(event) => setVoiceRate(Number(event.target.value))}>
                    <option value={0.85}>0.85×</option><option value={1}>1×</option><option value={1.15}>1.15×</option><option value={1.3}>1.3×</option>
                  </select>
                  <p className="voice-privacy-note">NVIDIA automatically detects speech in supported languages. Recordings are sent to NVIDIA for transcription and are not saved by this app.</p>
                </fieldset>
              </details>
            </div>
            {voiceError && <div className="notice notice-error voice-notice" role="alert">{voiceError}</div>}
            {voiceStatus && !voiceError && <p className="voice-status" role="status" aria-live="polite">{voiceStatus}</p>}
            {attachmentError && <div className="notice notice-error attachment-error" role="alert">{attachmentError}</div>}
            <form className="composer" onSubmit={(event) => { event.preventDefault(); void submitMessage(); }}>
              {chatAttachments.length > 0 && <fieldset className="chat-attachments"><legend className="visually-hidden">Documents attached to next message</legend>{chatAttachments.map((file) => <span className="chat-attachment" key={file.id}><DocumentIcon width={13} height={13} /> {file.filename}<button type="button" className="convert-document-button" disabled={busy || uploadingAttachment || convertingDocumentId === file.id} onClick={() => void downloadConvertedDocument(file)}>{convertingDocumentId === file.id ? "Preparing…" : "Download Word"}</button><button type="button" aria-label={`Remove ${file.filename} from next message`} onClick={() => setChatAttachments((current) => current.filter((item) => item.id !== file.id))}><CloseIcon width={13} height={13} /></button></span>)}<button type="button" className="analyze-documents-button" disabled={busy || uploadingAttachment} onClick={() => void submitMessage(`Analyze the uploaded document${chatAttachments.length > 1 ? "s" : ""}. Summarize the key points, explain important details, and cite the document sources. ${draft.trim() ? `Also address this request: ${draft.trim()}` : ""}`)}>Analyze {chatAttachments.length > 1 ? "documents" : "document"}</button></fieldset>}
              <textarea ref={composerRef} value={draft} onChange={(event) => updateDraft(event.target.value, event.currentTarget)} onKeyDown={onComposerKeyDown} placeholder="Message your assistant…" aria-label="Message your assistant" rows={1} maxLength={20_000} disabled={busy} />
              <div className="composer-footer">
                <span className="composer-hints">
                  <label className={`attach-button ${uploadingAttachment || busy ? "disabled" : ""}`} title="Attach documents or images for text extraction">
                    <PlusIcon width={14} height={14} />
                    <span>{uploadingAttachment ? "Uploading…" : "Add document"}</span>
                    <input type="file" accept=".txt,.md,.csv,.pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.webp,.tif,.tiff,.bmp,text/plain,text/markdown,text/csv,application/pdf,image/png,image/jpeg,image/webp,image/tiff,image/bmp,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation" onChange={(event) => void uploadChatAttachment(event)} disabled={uploadingAttachment || busy} aria-label="Add a document or image" />
                  </label>
                  <span><kbd>Enter</kbd> to send <span className="muted">·</span> <kbd>Shift + Enter</kbd> for a new line</span>
                </span>
                {busy ? (
                  <button className="send-button stop-button" type="button" aria-label="Stop generation" title="Stop generation" onClick={stopGeneration}><StopIcon width={15} height={15} /></button>
                ) : (
                  <button className="send-button" type="submit" aria-label="Send message" disabled={uploadingAttachment || (!draft.trim() && chatAttachments.length === 0)}><ArrowUpIcon width={17} height={17} /></button>
                )}
              </div>
            </form>
            <p className="composer-note">AI can make mistakes. Verify important information.</p>
          </div>
        </section>}
        {section === "voice" && <section className="content-page voice-assistant-page" aria-label="Voice assistant">
          <div className="page-heading">
            <div>
              <p className="eyebrow">Speak naturally</p>
              <h1>Voice assistant</h1>
              <p className="page-description">Dictate a message for review or talk with your assistant and hear its response.</p>
            </div>
            <div className="heading-orb" aria-hidden="true"><VoiceIcon width={22} height={22} /></div>
          </div>
          <div className="voice-live-layout">
            <section className="panel voice-assistant-panel voice-assistant-live-left">
              <h2>Assistant</h2>
              <p className="voice-mode-description">Your conversation replies appear here. Select Conversation mode to send recognized speech and hear the answer.</p>
              <div className="voice-assistant-live-messages" aria-live="polite">
                {messages.filter((message) => message.role === "assistant" && message.content.trim()).slice(-4).map((message) => (
                  <article key={message.id}>
                    <div className="message-meta">
                      <strong>Assistant</strong>
                      <time>{new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(message.created_at))}</time>
                    </div>
                    <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown></div>
                    <button type="button" className="voice-listen-button" onClick={() => void speakMessage(message)} disabled={!voiceId}><VolumeIcon width={13} height={13} /> Listen</button>
                  </article>
                ))}
                {messages.filter((message) => message.role === "assistant" && message.content.trim()).length === 0 && <p className="search-empty">Assistant responses will show here.</p>}
              </div>
            </section>
            <div className={`panel voice-assistant-panel voice-assistant-live-right ${isRecording || liveListening ? "is-listening" : ""}`}>
              <fieldset className="voice-mode-tabs"><legend className="visually-hidden">Choose voice mode</legend><button type="button" className={voiceMode === "dictation" ? "active" : ""} disabled={busy || isRecording || isTranscribing} onClick={() => setVoiceMode("dictation")}>Dictation</button><button type="button" className={voiceMode === "conversation" ? "active" : ""} disabled={busy || isRecording || isTranscribing} onClick={() => setVoiceMode("conversation")}>Conversation</button></fieldset>
              <p className="voice-mode-description">{voiceMode === "dictation" ? "Speak naturally. Review and edit your transcript in chat before sending." : "Ask aloud and hear the assistant’s response read back to you."}</p>
              <div className="voice-listening-indicator" aria-hidden="true"><VoiceIcon width={32} height={32} /></div>
              <button type="button" className={`button button-primary voice-primary-action ${liveListening || isRecording ? "recording" : ""}`} onClick={() => liveListening ? stopVoiceAssistant() : startLiveTranscription()} disabled={busy || isTranscribing} aria-pressed={liveListening}>
                {liveListening ? <StopIcon width={14} height={14} /> : <VoiceIcon width={16} height={16} />}
                <span>{liveListening ? "Stop live listening" : "Start live listening"}</span>
              </button>
              <button type="button" className="button voice-record-button" onClick={() => void toggleVoiceRecording()} disabled={busy || isTranscribing || liveListening}>{isRecording ? "Stop recording" : "Record, then transcribe"}</button>
              {(isRecording || liveListening || isTranscribing || speakingId !== null) && <button type="button" className="button voice-stop-button" onClick={stopVoiceAssistant}>Stop voice assistant</button>}
              <div className="live-transcript" aria-live="polite">
                <strong>Live transcription</strong>
                <p>{liveTranscript || liveInterim || (liveListening ? "Listening… start speaking." : "Your recognized words will appear here as you speak.")}</p>
                {liveTranscript && liveInterim && <p className="transcript-interim">{liveInterim}</p>}
                {liveTranscript && <div className="voice-transcript-actions"><button type="button" className="text-button" onClick={() => void cleanCurrentTranscript()} disabled={transcriptBusy}>{transcriptBusy ? "Cleaning…" : "Clean up"}</button><button type="button" className="text-button" onClick={() => void copyVoiceText(liveTranscript)}>Copy</button><button type="button" className="text-button" onClick={() => listenToVoiceText(liveTranscript)} disabled={!voiceId}>Listen</button><button type="button" className="text-button" onClick={() => saveVoiceTranscript(liveTranscript)}>Save</button></div>}
              </div>
              <section className="voice-history">
                <div className="voice-history-heading"><strong>Voice history</strong><button type="button" className="text-button" disabled={!voiceHistory.length} onClick={() => setVoiceHistory([])}>Clear history</button></div>
                {voiceHistory.length ? voiceHistory.map((entry) => <article key={entry.id}><time>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.createdAt))}</time><p>{entry.text}</p><div className="voice-transcript-actions"><button type="button" className="text-button" onClick={() => void copyVoiceText(entry.text)}>Copy</button><button type="button" className="text-button" disabled={!voiceId} onClick={() => listenToVoiceText(entry.text)}>Listen</button></div></article>) : <p className="search-empty">Saved transcripts will appear here.</p>}
              </section>
              {!voiceError && <p className="voice-live-status" role="status" aria-live="polite">{voiceStatus || (voiceMode === "dictation" ? "Ready · speech language detected automatically" : voiceLoading ? "Loading reply voices…" : voiceId ? `Ready · replies in ${languageName(voiceLanguage)}` : "Ready · choose a reply voice below")}</p>}
              <details className="voice-language-settings"><summary>Reply language and voice</summary><label className="voice-language-search">Search languages<input type="search" value={voiceLanguageSearch} onChange={(event) => setVoiceLanguageSearch(event.target.value)} placeholder="Search languages" aria-label="Search reply languages" /></label>
              <div className="voice-language-list" role="listbox" aria-label="Available reply languages">{voiceOptions.languages.filter((language) => `${languageName(language)} ${language}`.toLowerCase().includes(voiceLanguageSearch.trim().toLowerCase())).map((language) => <button type="button" role="option" aria-selected={voiceLanguage.toLowerCase() === language.toLowerCase()} key={language} onClick={() => { setVoiceLanguage(language); setVoiceId(voiceOptions.voices.find((voice) => voice.language.toLowerCase() === language.toLowerCase())?.id || ""); }}>{languageName(language)} ({language}){voiceLanguage.toLowerCase() === language.toLowerCase() ? " ✓" : ""}</button>)}</div></details>
              {voiceError && <div className="notice notice-error voice-notice" role="alert">{voiceError}</div>}
              {voiceStatus && !voiceError && <p className="voice-status" role="status" aria-live="polite">{voiceStatus}</p>}
              <button type="button" className="text-button" onClick={() => setSection("chat")}>Return to conversations →</button>
            </div>
          </div>
        </section>}
        {section === "memories" && <MemoryPanel />}
        {section === "documents" && <DocumentsPanel />}
        {section === "settings" && <SettingsPanel user={user} onSignOut={() => void signOut()} onAccountDeleted={handleAccountDeleted} />}
      </main>
    </div>
  );
}

function MessageBubble({ message, isSpeaking, onListen, onStop, canRegenerate, onRegenerate }: { message: Message; isSpeaking: boolean; onListen: () => void; onStop: () => void; canRegenerate: boolean; onRegenerate: () => void }) {
  const [copyStatus, setCopyStatus] = useState("");
  const [exportStatus, setExportStatus] = useState("");
  const [exporting, setExporting] = useState(false);
  const isAssistant = message.role === "assistant";
  if (isAssistant && !message.content && !message.sources.length) return null;
  async function copyResponse() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopyStatus("Copied");
      window.setTimeout(() => setCopyStatus(""), 1_500);
    } catch {
      setCopyStatus("Copy unavailable");
      window.setTimeout(() => setCopyStatus(""), 2_500);
    }
  }
  async function exportAsWord() {
    setExporting(true);
    setExportStatus("");
    try {
      const blob = await api.exportAnalysisDocx("Image and document analysis", message.content);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "image-document-analysis.docx";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      setExportStatus("Downloaded");
    } catch (reason) {
      setExportStatus(reason instanceof Error ? reason.message : "Could not export this document.");
    } finally {
      setExporting(false);
      window.setTimeout(() => setExportStatus(""), 4_000);
    }
  }
  return (
    <article className={`message-row ${isAssistant ? "assistant-message" : "user-message"}`}>
      {isAssistant && <div className="assistant-avatar" aria-hidden="true"><BrandMarkIcon width={14} height={14} /></div>}
      <div className="message-content-wrap">
        <div className="message-meta"><strong>{isAssistant ? "Assistant" : "You"}</strong><time dateTime={message.created_at}>{new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(message.created_at))}</time></div>
        <div className="message-content">{isAssistant ? <div className="markdown-body"><ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            code({ className, children }) {
              const language = className?.match(/language-([\w+-]+)/u)?.[1];
              if (!language) return <code className={className}>{children}</code>;
              const source = String(children).replace(/\n$/u, "");
              return <code className={className}>{highlightCode(source, language)}</code>;
            },
          }}
        >{message.content}</ReactMarkdown></div> : <p>{message.content}</p>}</div>
        {isAssistant && message.content.trim() && <div className="response-actions">
          <button type="button" className="voice-listen-button" onClick={copyResponse} aria-label="Copy assistant response" title={copyStatus || "Copy response"}><CopyIcon width={13} height={13} /> {copyStatus || "Copy"}</button>
          <button type="button" className="voice-listen-button" onClick={() => void exportAsWord()} disabled={exporting} aria-label="Download professional Word document" title={exportStatus || "Download formatted Word document"}><DownloadIcon width={13} height={13} /> {exporting ? "Preparing…" : exportStatus || "Download Word"}</button>
          <button type="button" className="voice-listen-button" onClick={isSpeaking ? onStop : onListen} aria-label={isSpeaking ? "Stop spoken reply" : "Listen to assistant reply"}>{isSpeaking ? <StopIcon width={13} height={13} /> : <VolumeIcon width={13} height={13} />} {isSpeaking ? "Stop" : "Listen"}</button>
          {canRegenerate && <button type="button" className="voice-listen-button" onClick={onRegenerate} aria-label="Regenerate assistant response"><RefreshIcon width={13} height={13} /> Regenerate</button>}
        </div>}
        {isAssistant && message.sources.length > 0 && <details className="source-list"><summary>Sources from your knowledge base <span>{message.sources.length}</span></summary><div className="source-cards">{message.sources.map((source) => <article key={`${source.document_id}-${source.excerpt.slice(0, 20)}`}><strong><DocumentIcon width={13} height={13} /> {source.filename}</strong><p>{source.excerpt}</p></article>)}</div></details>}
      </div>
    </article>
  );
}

