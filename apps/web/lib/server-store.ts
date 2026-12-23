import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import type {
  AssistantSettings,
  Conversation,
  DocumentFile,
  Memory,
  Message,
  Source,
  ToolInfo,
  User,
} from "@/types";

export type StoredUser = User & {
  passwordHash: string;
  sessionVersion: number;
  preferences: AssistantSettings;
};

export type StoredConversation = Conversation & {
  userId: string;
};

export type StoredMessage = Message & {
  conversationId: string;
};

export type StoredMemory = Memory & {
  userId: string;
};

export type StoredDocumentChunk = {
  documentId: string;
  chunkIndex: number;
  content: string;
};

export type StoredDocument = DocumentFile & {
  userId: string;
  content: string;
  imageDataBase64: string | null;
  imageMimeType: string | null;
  chunks: StoredDocumentChunk[];
};

type MemoryStore = {
  users: Map<string, StoredUser>;
  usersByEmail: Map<string, string>;
  conversations: Map<string, StoredConversation>;
  messages: Map<string, StoredMessage[]>;
  memories: Map<string, StoredMemory>;
  documents: Map<string, StoredDocument>;
};

const globalForStore = globalThis as unknown as { __personalAiStore?: MemoryStore };

export function getStore(): MemoryStore {
  if (!globalForStore.__personalAiStore) {
    globalForStore.__personalAiStore = {
      users: new Map(),
      usersByEmail: new Map(),
      conversations: new Map(),
      messages: new Map(),
      memories: new Map(),
      documents: new Map(),
    };
  }
  return globalForStore.__personalAiStore;
}

const SESSION_SECRET =
  process.env.SECRET_KEY || "development-only-secret-key-change-before-production-123456";
const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE || "Asia/Kolkata";
export const ALL_TOOL_NAMES = ["calculator", "current_time", "document_search"] as const;

export function defaultPreferences(): AssistantSettings {
  return {
    model_id: process.env.NVIDIA_MODEL || null,
    response_style: "clear",
    timezone: DEFAULT_TIMEZONE,
    enabled_tools: [...ALL_TOOL_NAMES],
  };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSessionToken(userId: string, sessionVersion: number): string {
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, sv: sessionVersion, exp }),
    "utf8",
  ).toString("base64url");
  const sig = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined,
): { userId: string; sessionVersion: number } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  const expectedSig = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  try {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      sv?: number;
      exp?: number;
    };
    if (
      typeof parsed.sub !== "string" ||
      typeof parsed.sv !== "number" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { userId: parsed.sub, sessionVersion: parsed.sv };
  } catch {
    return null;
  }
}

export function newCsrfToken(): string {
  return randomBytes(24).toString("base64url");
}

export function toPublicUser(user: StoredUser): User {
  return {
    id: user.id,
    email: user.email,
    created_at: user.created_at,
  };
}

export function chunkText(content: string): string[] {
  const CHUNK_SIZE = 1200;
  const CHUNK_OVERLAP = 120;
  const normalized = content.trim();
  if (!normalized) return [];
  const chunks: string[] = [];
  let start = 0;
  while (start < normalized.length) {
    let end = Math.min(start + CHUNK_SIZE, normalized.length);
    if (end < normalized.length) {
      const newlineBoundary = normalized.lastIndexOf("\n", end);
      const spaceBoundary = normalized.lastIndexOf(" ", end);
      const boundary =
        newlineBoundary > start + Math.floor(CHUNK_SIZE / 2)
          ? newlineBoundary
          : spaceBoundary > start + Math.floor(CHUNK_SIZE / 2)
            ? spaceBoundary
            : -1;
      if (boundary > start) end = boundary;
    }
    const part = normalized.slice(start, end).trim();
    if (part) chunks.push(part);
    if (end >= normalized.length) break;
    start = Math.max(end - CHUNK_OVERLAP, start + 1);
  }
  return chunks;
}

export function rankText(query: string, text: string): number {
  const q = query.toLowerCase().trim();
  const target = text.toLowerCase();
  if (!q || !target) return 0;
  let score = target.includes(q) ? 10 : 0;
  const terms = q
    .split(/[^\p{L}\p{N}]+/u)
    .map((item) => item.trim())
    .filter((item) => item.length >= 2);
  for (const term of terms) {
    let idx = target.indexOf(term);
    let count = 0;
    while (idx !== -1 && count < 20) {
      count += 1;
      idx = target.indexOf(term, idx + term.length);
    }
    if (count > 0) score += 1 + Math.min(count, 5) * 0.25;
  }
  return score;
}

export function searchUserDocuments(userId: string, query: string, limit = 5): Source[] {
  const store = getStore();
  const ranked: Array<{
    score: number;
    chunkIndex: number;
    filename: string;
    documentId: string;
    content: string;
  }> = [];

  for (const doc of store.documents.values()) {
    if (doc.userId !== userId) continue;
    const filenameBonus = doc.filename.toLowerCase().includes(query.toLowerCase()) ? 1_000_000 : 0;
    for (const chunk of doc.chunks) {
      const score = filenameBonus + rankText(query, chunk.content);
      if (score > 0) {
        ranked.push({
          score,
          chunkIndex: chunk.chunkIndex,
          filename: doc.filename,
          documentId: doc.id,
          content: chunk.content,
        });
      }
    }
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.chunkIndex - b.chunkIndex;
  });

  const results: Source[] = [];
  const seen = new Set<string>();
  for (const item of ranked) {
    const key = `${item.documentId}:${item.chunkIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      document_id: item.documentId,
      filename: item.filename,
      excerpt: item.content.replace(/\s+/g, " ").trim(),
      score: Math.round(item.score * 1000) / 1000,
    });
    if (results.length >= limit) break;
  }
  return results;
}

export function retrieveUserMemories(userId: string, query: string, limit = 5): StoredMemory[] {
  const store = getStore();
  const userMemories = [...store.memories.values()].filter((m) => m.userId === userId);
  const scored = userMemories
    .map((memory) => ({ memory, score: rankText(query, memory.content) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
  if (scored.length > 0) return scored.slice(0, limit).map((e) => e.memory);
  return userMemories.slice(0, limit);
}

export function evaluateArithmetic(expression: string): number {
  const trimmed = expression.trim();
  if (!trimmed || trimmed.length > 200) {
    throw new Error("Expression must be between 1 and 200 characters");
  }

  type Token =
    | { type: "num"; value: number }
    | { type: "op"; value: string }
    | { type: "paren"; value: "(" | ")" };

  const tokens: Token[] = [];
  let i = 0;
  while (i < trimmed.length) {
    const ch = trimmed[i];
    if (ch === " " || ch === "\t" || ch === "\n") {
      i += 1;
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i += 1;
      continue;
    }
    if (trimmed.slice(i, i + 2) === "**" || trimmed.slice(i, i + 2) === "//") {
      tokens.push({ type: "op", value: trimmed.slice(i, i + 2) });
      i += 2;
      continue;
    }
    if ("+-*/%".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    const numMatch = trimmed.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
    if (numMatch) {
      const value = Number(numMatch[0]);
      if (!Number.isFinite(value) || Math.abs(value) > 1e100) {
        throw new Error("Number is too large");
      }
      tokens.push({ type: "num", value });
      i += numMatch[0].length;
      continue;
    }
    throw new Error("Only numbers and basic arithmetic operators are supported");
  }

  if (tokens.length === 0 || tokens.length > 60) {
    throw new Error("Enter a valid arithmetic expression");
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => {
    const t = tokens[pos];
    pos += 1;
    return t;
  };

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const next = peek();
      if (next?.type === "op" && (next.value === "+" || next.value === "-")) {
        consume();
        const right = parseTerm();
        left = next.value === "+" ? left + right : left - right;
        if (!Number.isFinite(left) || Math.abs(left) > 1e100) {
          throw new Error("Result is too large");
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (true) {
      const next = peek();
      if (
        next?.type === "op" &&
        (next.value === "*" || next.value === "/" || next.value === "//" || next.value === "%")
      ) {
        consume();
        const right = parsePower();
        if ((next.value === "/" || next.value === "//" || next.value === "%") && right === 0) {
          throw new Error("Division by zero is not allowed");
        }
        if (next.value === "*") left = left * right;
        else if (next.value === "/") left = left / right;
        else if (next.value === "//") left = Math.floor(left / right);
        else left = left % right;
        if (!Number.isFinite(left) || Math.abs(left) > 1e100) {
          throw new Error("Result is too large");
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    const next = peek();
    if (next?.type === "op" && next.value === "**") {
      consume();
      const exp = parsePower();
      if (Math.abs(exp) > 12) {
        throw new Error("Exponent must be between -12 and 12");
      }
      const res = base ** exp;
      if (!Number.isFinite(res) || Math.abs(res) > 1e100) {
        throw new Error("Result is too large");
      }
      return res;
    }
    return base;
  }

  function parseUnary(): number {
    const next = peek();
    if (next?.type === "op" && (next.value === "+" || next.value === "-")) {
      consume();
      const val = parseUnary();
      return next.value === "-" ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const next = peek();
    if (!next) throw new Error("Enter a valid arithmetic expression");
    if (next.type === "num") {
      consume();
      return next.value;
    }
    if (next.type === "paren" && next.value === "(") {
      consume();
      const val = parseExpression();
      const closing = consume();
      if (closing?.type !== "paren" || closing.value !== ")") {
        throw new Error("Mismatched parentheses");
      }
      return val;
    }
    throw new Error("Enter a valid arithmetic expression");
  }

  const result = parseExpression();
  if (pos !== tokens.length) {
    throw new Error("Enter a valid arithmetic expression");
  }
  return result;
}

export const TOOL_DEFINITIONS: ToolInfo[] = [
  {
    name: "calculator",
    description: "Evaluate basic arithmetic without executing code.",
    input_schema: {
      type: "object",
      properties: { expression: { type: "string", minLength: 1, maxLength: 200 } },
      required: ["expression"],
    },
  },
  {
    name: "current_time",
    description: "Get the current time in an IANA time zone.",
    input_schema: {
      type: "object",
      properties: { timezone: { type: "string", minLength: 1, maxLength: 80 } },
      required: ["timezone"],
    },
  },
  {
    name: "document_search",
    description: "Search this account's uploaded text and Markdown documents.",
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", minLength: 1, maxLength: 500 },
        limit: { type: "integer", minimum: 1, maximum: 10, default: 5 },
      },
      required: ["query"],
    },
  },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildDocxBuffer(title: string, subtitle: string, content: string): Buffer {
  const paragraphs: string[] = [
    `<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="40"/><w:color w:val="4851BE"/></w:rPr><w:t>${escapeXml(title)}</w:t></w:r></w:p>`,
    `<w:p><w:r><w:rPr><w:sz w:val="20"/><w:color w:val="6E778A"/></w:rPr><w:t>${escapeXml(subtitle)}</w:t></w:r></w:p>`,
  ];

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      paragraphs.push("<w:p/>");
      continue;
    }
    if (line.startsWith("### ")) {
      paragraphs.push(
        `<w:p><w:r><w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="4851BE"/></w:rPr><w:t>${escapeXml(line.slice(4))}</w:t></w:r></w:p>`,
      );
    } else if (line.startsWith("## ") || line.startsWith("# ")) {
      const heading = line.startsWith("## ") ? line.slice(3) : line.slice(2);
      paragraphs.push(
        `<w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/><w:color w:val="4851BE"/></w:rPr><w:t>${escapeXml(heading)}</w:t></w:r></w:p>`,
      );
    } else {
      paragraphs.push(
        `<w:p><w:r><w:rPr><w:sz w:val="21"/><w:color w:val="28303E"/></w:rPr><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`,
      );
    }
  }

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphs.join("\n    ")}
    <w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr>
  </w:body>
</w:document>`;

  const entries: Array<{ name: string; data: Buffer }> = [
    { name: "[Content_Types].xml", data: Buffer.from(contentTypes, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(rels, "utf8") },
    { name: "word/document.xml", data: Buffer.from(documentXml, "utf8") },
  ];

  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(size, 18);
    localHeader.writeUInt32LE(size, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBuf.copy(localHeader, 30);

    localParts.push(localHeader, entry.data);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(size, 20);
    centralHeader.writeUInt32LE(size, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBuf.copy(centralHeader, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

export type ProviderConfig = {
  id: string;
  label: string;
  keys: string[];
  baseUrl: string;
};

function splitKeys(...values: Array<string | undefined>): string[] {
  const keys: string[] = [];
  for (const raw of values) {
    if (!raw) continue;
    for (const part of raw.replace(/\r/g, "\n").replace(/;/g, "\n").replace(/,/g, "\n").split("\n")) {
      const key = part.trim();
      if (key && !keys.includes(key)) keys.push(key);
    }
  }
  return keys.slice(0, 10);
}

export function getConfiguredProviders(): ProviderConfig[] {
  const candidates: ProviderConfig[] = [
    {
      id: "nvidia",
      label: "NVIDIA",
      keys: splitKeys(process.env.NVIDIA_API_KEYS, process.env.NVIDIA_API_KEY),
      baseUrl: (process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1").replace(/\/+$/, ""),
    },
    {
      id: "openai",
      label: "OpenAI",
      keys: splitKeys(process.env.OPENAI_API_KEYS, process.env.OPENAI_API_KEY),
      baseUrl: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, ""),
    },
    {
      id: "google",
      label: "Google",
      keys: splitKeys(process.env.GOOGLE_API_KEYS, process.env.GOOGLE_API_KEY, process.env.GEMINI_API_KEY),
      baseUrl: (process.env.GOOGLE_BASE_URL || "https://generativelanguage.googleapis.com/v1beta/openai").replace(/\/+$/, ""),
    },
    {
      id: "freellmapi",
      label: "FreeLLMAPI",
      keys: splitKeys(process.env.FREELLMAPI_API_KEYS, process.env.FREELLMAPI_API_KEY),
      baseUrl: (process.env.FREELLMAPI_BASE_URL || "http://127.0.0.1:31415/v1").replace(/\/+$/, ""),
    },
    {
      id: "omniroute",
      label: "OmniRoute",
      keys: splitKeys(process.env.OMNIROUTE_API_KEYS, process.env.OMNIROUTE_API_KEY),
      baseUrl: (process.env.OMNIROUTE_BASE_URL || "http://127.0.0.1:20128/v1").replace(/\/+$/, ""),
    },
  ];
  return candidates.filter((p) => p.keys.length > 0);
}

export function newId(): string {
  return randomUUID();
}
