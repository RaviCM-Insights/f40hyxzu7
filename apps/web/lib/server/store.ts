import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getServerEnv } from "@/lib/server/env";
import type {
  AcademyPreferences,
  AcademyState,
  AssistantSettings,
  Conversation,
  DocumentFile,
  Memory,
  Message,
  Source,
  ToolInfo,
  User,
} from "@/types";
import type { CallDetail, CallEntry } from "@/lib/call-sessions";

export interface UserRecord extends User {
  passwordHash: string;
  sessionVersion: number;
  preferences: AssistantSettings;
}

export interface ConversationRecord extends Conversation {
  userId: string;
}

export interface MessageRecord extends Message {
  conversationId: string;
}

export interface MemoryRecord extends Memory {
  userId: string;
}

export interface DocumentRecord extends DocumentFile {
  userId: string;
  content: string;
  chunks: string[];
  imageBase64?: string;
  imageMimeType?: string;
}

export interface CallSessionRecord extends CallDetail {
  userId: string;
}

interface StoreState {
  users: Map<string, UserRecord>;
  usersByEmail: Map<string, string>;
  conversations: Map<string, ConversationRecord>;
  messages: Map<string, MessageRecord[]>;
  memories: Map<string, MemoryRecord>;
  documents: Map<string, DocumentRecord>;
  callSessions: Map<string, CallSessionRecord>;
  academyStates: Map<string, AcademyState>;
  resetTokens: Map<string, { userId: string; expiresAt: number }>;
}

interface SerializedStore {
  users: [string, UserRecord][];
  usersByEmail: [string, string][];
  conversations: [string, ConversationRecord][];
  messages: [string, MessageRecord[]][];
  memories: [string, MemoryRecord][];
  documents: [string, DocumentRecord][];
  callSessions: [string, CallSessionRecord][];
  academyStates: [string, AcademyState][];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "academy-store.json");

function createEmptyStore(): StoreState {
  return {
    users: new Map(),
    usersByEmail: new Map(),
    conversations: new Map(),
    messages: new Map(),
    memories: new Map(),
    documents: new Map(),
    callSessions: new Map(),
    academyStates: new Map(),
    resetTokens: new Map(),
  };
}

function hydrateStore(): StoreState {
  const next = createEmptyStore();
  try {
    if (!fs.existsSync(STORE_FILE)) return next;
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    if (!raw.trim()) return next;
    const parsed = JSON.parse(raw) as Partial<SerializedStore>;
    if (Array.isArray(parsed.users)) next.users = new Map(parsed.users);
    if (Array.isArray(parsed.usersByEmail)) next.usersByEmail = new Map(parsed.usersByEmail);
    if (Array.isArray(parsed.conversations)) next.conversations = new Map(parsed.conversations);
    if (Array.isArray(parsed.messages)) next.messages = new Map(parsed.messages);
    if (Array.isArray(parsed.memories)) next.memories = new Map(parsed.memories);
    if (Array.isArray(parsed.documents)) next.documents = new Map(parsed.documents);
    if (Array.isArray(parsed.callSessions)) next.callSessions = new Map(parsed.callSessions);
    if (Array.isArray(parsed.academyStates)) next.academyStates = new Map(parsed.academyStates);
  } catch {
    // Start cleanly if the persisted snapshot is unreadable.
  }
  return next;
}

const globalForStore = globalThis as unknown as { __personalAiStore?: StoreState };

export const store: StoreState = globalForStore.__personalAiStore ?? hydrateStore();

globalForStore.__personalAiStore = store;

export function persistStore(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const snapshot: SerializedStore = {
      users: Array.from(store.users.entries()),
      usersByEmail: Array.from(store.usersByEmail.entries()),
      conversations: Array.from(store.conversations.entries()),
      messages: Array.from(store.messages.entries()),
      memories: Array.from(store.memories.entries()),
      documents: Array.from(store.documents.entries()),
      callSessions: Array.from(store.callSessions.entries()),
      academyStates: Array.from(store.academyStates.entries()),
    };
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(snapshot), "utf8");
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    // Keep runtime operational even on read-only filesystems.
  }
}

const SECRET_KEY = getServerEnv("SECRET_KEY") || "development-only-secret-key-change-before-production-123456";
export const SESSION_COOKIE = "assistant_session";
export const CSRF_COOKIE = "assistant_csrf";
export const TOOL_NAMES = ["calculator", "current_time", "document_search"] as const;

export function defaultSettings(): AssistantSettings {
  return {
    model_id: null,
    response_style: "clear",
    timezone: getServerEnv("DEFAULT_TIMEZONE") || "Asia/Kolkata",
    enabled_tools: [...TOOL_NAMES],
  };
}

export function defaultAcademyPreferences(): AcademyPreferences {
  return {
    accountCurrency: "USD",
    defaultRiskPercent: 1,
    dailyGoalMinutes: 30,
    experienceLevel: "beginner",
  };
}

export function defaultAcademyState(): AcademyState {
  return {
    completedTopics: [],
    completedChapters: [],
    masteredCandlesticks: [],
    topicQuizScores: {},
    chapterQuizScores: {},
    labAttempts: [],
    quizHistory: [],
    journalEntries: [],
    studyDates: [],
    recentActivity: [],
    revisionQueue: [],
    preferences: defaultAcademyPreferences(),
    updatedAt: new Date().toISOString(),
  };
}

export function getOrCreateAcademyState(userId: string): AcademyState {
  let current = store.academyStates.get(userId);
  if (!current) {
    current = defaultAcademyState();
    store.academyStates.set(userId, current);
  }
  return current;
}

export function recordStudyDay(state: AcademyState): void {
  const today = new Date().toISOString().slice(0, 10);
  if (!state.studyDates.includes(today)) {
    state.studyDates.push(today);
    state.studyDates.sort();
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSessionToken(userId: string, sessionVersion: number): string {
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const payload = Buffer.from(JSON.stringify({ sub: userId, v: sessionVersion, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET_KEY).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { userId: string; sessionVersion: number } | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", SECRET_KEY).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      v?: number;
      exp?: number;
    };
    if (!data.sub || typeof data.v !== "number" || typeof data.exp !== "number") return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return { userId: data.sub, sessionVersion: data.v };
  } catch {
    return null;
  }
}

export function publicUser(record: UserRecord): User {
  return {
    id: record.id,
    email: record.email,
    created_at: record.created_at,
  };
}

export function chunkText(text: string, size = 900, overlap = 120): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < normalized.length) {
    const end = Math.min(normalized.length, cursor + size);
    chunks.push(normalized.slice(cursor, end));
    if (end >= normalized.length) break;
    cursor = Math.max(cursor + 1, end - overlap);
  }
  return chunks;
}

export function searchDocumentsForUser(userId: string, query: string, limit = 5): Source[] {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (!terms.length) return [];

  const matches: Source[] = [];
  for (const doc of store.documents.values()) {
    if (doc.userId !== userId) continue;
    const chunks = doc.chunks.length ? doc.chunks : [doc.content];
    for (const chunk of chunks) {
      const lower = chunk.toLowerCase();
      let hits = 0;
      for (const term of terms) {
        if (lower.includes(term)) hits += 1;
      }
      if (hits > 0 || lower.includes(query.toLowerCase())) {
        matches.push({
          document_id: doc.id,
          filename: doc.filename,
          excerpt: chunk.slice(0, 340).trim(),
          score: Number((hits / terms.length).toFixed(2)),
        });
      }
    }
  }
  return matches.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, limit);
}

export function evaluateArithmetic(raw: string): number {
  const expr = raw.trim();
  if (!expr || expr.length > 200) throw new Error("Expression must be between 1 and 200 characters.");
  const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/()%^]/g);
  if (!tokens || tokens.join("") !== expr.replace(/\s+/g, "")) {
    throw new Error("Only numbers and basic arithmetic operators (+, -, *, /, %, ^) are supported.");
  }

  let index = 0;
  function peek(): string | undefined {
    return tokens?.[index];
  }
  function consume(): string | undefined {
    const t = tokens?.[index];
    index += 1;
    return t;
  }

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = consume();
      const right = parsePower();
      if ((op === "/" || op === "%") && right === 0) {
        throw new Error("Division by zero is not allowed.");
      }
      left = op === "*" ? left * right : op === "/" ? left / right : left % right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === "^") {
      consume();
      const exp = parsePower();
      if (Math.abs(exp) > 12) throw new Error("Exponent must be between -12 and 12.");
      return base ** exp;
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === "+") {
      consume();
      return parseUnary();
    }
    if (peek() === "-") {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const next = peek();
    if (next === "(") {
      consume();
      const value = parseExpression();
      if (consume() !== ")") throw new Error("Unmatched parenthesis in expression.");
      return value;
    }
    if (next && /^\d+(?:\.\d+)?$/.test(next)) {
      consume();
      return Number(next);
    }
    throw new Error("Enter a valid arithmetic expression.");
  }

  const result = parseExpression();
  if (index !== tokens.length || !Number.isFinite(result)) {
    throw new Error("Enter a valid arithmetic expression.");
  }
  return result;
}

export function getToolDefinitions(): ToolInfo[] {
  return [
    {
      name: "calculator",
      description: "Evaluate basic arithmetic without executing code.",
      input_schema: {
        type: "object",
        properties: { expression: { type: "string" } },
        required: ["expression"],
      },
    },
    {
      name: "current_time",
      description: "Get the current time in an IANA time zone.",
      input_schema: {
        type: "object",
        properties: { timezone: { type: "string" } },
        required: ["timezone"],
      },
    },
    {
      name: "document_search",
      description: "Search this account's uploaded text and Markdown documents.",
      input_schema: {
        type: "object",
        properties: { query: { type: "string" }, limit: { type: "integer" } },
        required: ["query"],
      },
    },
  ];
}

export function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function formatTimeInZone(tz: string): { timezone: string; iso_time: string; display: string } {
  if (!isValidTimezone(tz)) {
    throw new Error("Use a valid IANA time zone, such as Asia/Kolkata");
  }
  const now = new Date();
  const display = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(now);
  return {
    timezone: tz,
    iso_time: now.toISOString(),
    display,
  };
}

export function deleteUserAccount(userId: string): void {
  const user = store.users.get(userId);
  if (user) {
    store.usersByEmail.delete(user.email);
    store.users.delete(userId);
  }
  for (const [id, conv] of store.conversations.entries()) {
    if (conv.userId === userId) {
      store.conversations.delete(id);
      store.messages.delete(id);
    }
  }
  for (const [id, mem] of store.memories.entries()) {
    if (mem.userId === userId) store.memories.delete(id);
  }
  for (const [id, doc] of store.documents.entries()) {
    if (doc.userId === userId) store.documents.delete(id);
  }
  for (const [id, call] of store.callSessions.entries()) {
    if (call.userId === userId) store.callSessions.delete(id);
  }
  store.academyStates.delete(userId);
  persistStore();
}

export function stripCallEntryUser(session: CallSessionRecord): CallDetail {
  const { userId: _ignored, ...rest } = session;
  return rest;
}

export function callSummaryOf(session: CallSessionRecord): Omit<CallDetail, "brief" | "entries"> {
  const { userId: _u, brief: _b, entries: _e, ...summary } = session;
  return summary;
}

export function createCallEntry(kind: CallEntry["kind"], text: string, reply: string | null = null, id?: string): CallEntry {
  return {
    id: id || crypto.randomUUID(),
    kind,
    text,
    reply,
    created_at: new Date().toISOString(),
  };
}
