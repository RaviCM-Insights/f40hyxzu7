import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildDocx,
  buildPreviewPng,
  buildWavAudio,
  buildXlsx,
  type DocxPayload,
  type XlsxPayload,
} from "@/lib/server/files";
import {
  LlmProviderError,
  generateAssistantText,
  generateStructuredArtifact,
  getDefaultModelId,
  listAvailableModels,
} from "@/lib/server/llm";
import {
  CSRF_COOKIE,
  SESSION_COOKIE,
  TOOL_NAMES,
  callSummaryOf,
  chunkText,
  createCallEntry,
  createSessionToken,
  defaultAcademyState,
  defaultSettings,
  deleteUserAccount,
  evaluateArithmetic,
  formatTimeInZone,
  getOrCreateAcademyState,
  getToolDefinitions,
  hashPassword,
  isValidTimezone,
  persistStore,
  publicUser,
  recordStudyDay,
  searchDocumentsForUser,
  store,
  stripCallEntryUser,
  verifyPassword,
  verifySessionToken,
  type CallSessionRecord,
  type UserRecord,
} from "@/lib/server/store";
import type {
  AcademyPreferences,
  AcademyQuizAttempt,
  AssistantSettings,
  DemoJournalEntry,
  Source,
} from "@/types";
import type { CallAction, CallMode } from "@/lib/call-sessions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

function jsonError(detail: string | { code: string; message: string }, status: number) {
  return NextResponse.json({ detail }, { status });
}

function isSecureRequest(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0]?.trim() === "https";
  return request.url.startsWith("https://");
}

function setAuthCookies(response: NextResponse, request: NextRequest, user: UserRecord, csrf: string): void {
  const secure = isSecureRequest(request);
  const sameSite = secure ? "none" : "lax";
  const maxAge = 12 * 3600;
  response.cookies.set(SESSION_COOKIE, createSessionToken(user.id, user.sessionVersion), {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge,
  });
  response.cookies.set(CSRF_COOKIE, csrf, {
    httpOnly: false,
    secure,
    sameSite,
    path: "/",
    maxAge,
  });
}

function clearAuthCookies(response: NextResponse, request: NextRequest): void {
  const secure = isSecureRequest(request);
  const sameSite = secure ? "none" : "lax";
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(CSRF_COOKIE, "", {
    httpOnly: false,
    secure,
    sameSite,
    path: "/",
    maxAge: 0,
  });
}

function authenticate(request: NextRequest): UserRecord | null {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const parsed = verifySessionToken(token);
  if (!parsed) return null;
  const user = store.users.get(parsed.userId);
  if (!user || user.sessionVersion !== parsed.sessionVersion) return null;
  return user;
}

async function readJson<T>(request: NextRequest): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.includes("\0") || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
    return null;
  }
  return normalized;
}

function buildSseStream(
  sources: Source[],
  replyText: string,
  onComplete: () => void,
): NextResponse {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      if (sources.length > 0) {
        send("sources", { sources });
      }
      const chunks = replyText.match(/.{1,48}(?:\s|$)|\S+/gs) ?? [replyText];
      for (const chunk of chunks) {
        send("delta", { text: chunk });
        await new Promise((resolve) => setTimeout(resolve, 12));
      }
      onComplete();
      send("done", {});
      controller.close();
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

function extractReadableText(filename: string, bytes: Buffer): { content: string; imageMimeType?: string } {
  const dot = filename.lastIndexOf(".");
  const ext = dot >= 0 ? filename.slice(dot).toLowerCase() : "";
  const imageMimes: Record<string, string> = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".tif": "image/tiff",
    ".tiff": "image/tiff",
    ".bmp": "image/bmp",
  };
  if (ext in imageMimes) {
    return { content: `Uploaded image: ${filename}`, imageMimeType: imageMimes[ext] };
  }
  if (ext === ".txt" || ext === ".md" || ext === ".csv") {
    const raw = bytes.toString("utf8").replace(/^\uFEFF/, "");
    if (ext === ".csv") {
      return {
        content: raw
          .split(/\r?\n/)
          .map((line) => line.split(",").map((cell) => cell.trim()).join(" | "))
          .join("\n"),
      };
    }
    return { content: raw };
  }
  const asciiRuns = bytes.toString("latin1").match(/[A-Za-z0-9 ,.;:!?'"()\-_/]{6,}/g) ?? [];
  const extracted = asciiRuns.slice(0, 200).join(" ").replace(/\s+/g, " ").trim();
  return {
    content: extracted || `Uploaded document ${filename} (${bytes.length} bytes).`,
  };
}

function linesToDocxPayload(title: string, content: string): DocxPayload {
  const paragraphs = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return {
    title,
    subtitle: "Personal AI Workspace Export",
    sections: [
      {
        heading: "Content",
        paragraphs: paragraphs.length ? paragraphs : ["No text content."],
      },
    ],
  };
}

async function handleRequest(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { path: segments } = await context.params;
  const route = `/${segments.join("/")}`;
  const method = request.method.toUpperCase();

  // --- Auth Routes ---
  if (route === "/auth/register" && method === "POST") {
    const body = await readJson<{ email?: string; password?: string }>(request);
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email) return jsonError("Enter a valid email address", 422);
    if (password.length < 12 || password.length > 256) {
      return jsonError("Password must be between 12 and 256 characters", 422);
    }
    if (store.usersByEmail.has(email)) {
      return jsonError("An account with this email already exists", 409);
    }
    const user: UserRecord = {
      id: crypto.randomUUID(),
      email,
      passwordHash: hashPassword(password),
      sessionVersion: 1,
      created_at: new Date().toISOString(),
      preferences: defaultSettings(),
    };
    store.users.set(user.id, user);
    store.usersByEmail.set(email, user.id);
    getOrCreateAcademyState(user.id);
    persistStore();
    const csrf = crypto.randomBytes(24).toString("base64url");
    const response = NextResponse.json({ user: publicUser(user), csrf_token: csrf }, { status: 201 });
    setAuthCookies(response, request, user, csrf);
    return response;
  }

  if (route === "/auth/demo-student" && method === "POST") {
    const email = "student@trading.academy";
    const userId = store.usersByEmail.get(email);
    let user = userId ? store.users.get(userId) : undefined;
    if (!user) {
      user = {
        id: crypto.randomUUID(),
        email,
        passwordHash: hashPassword(crypto.randomBytes(24).toString("hex")),
        sessionVersion: 1,
        created_at: new Date().toISOString(),
        preferences: defaultSettings(),
      };
      store.users.set(user.id, user);
      store.usersByEmail.set(email, user.id);
      getOrCreateAcademyState(user.id);
      persistStore();
    }
    const csrf = crypto.randomBytes(24).toString("base64url");
    const response = NextResponse.json({ user: publicUser(user), csrf_token: csrf });
    setAuthCookies(response, request, user, csrf);
    return response;
  }

  if (route === "/auth/login" && method === "POST") {
    const body = await readJson<{ email?: string; password?: string }>(request);
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";
    const userId = email ? store.usersByEmail.get(email) : undefined;
    const user = userId ? store.users.get(userId) : undefined;
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonError("Email or password is incorrect", 401);
    }
    const csrf = crypto.randomBytes(24).toString("base64url");
    const response = NextResponse.json({ user: publicUser(user), csrf_token: csrf });
    setAuthCookies(response, request, user, csrf);
    return response;
  }

  if (route === "/auth/password-reset/request" && method === "POST") {
    const body = await readJson<{ email?: string }>(request);
    const email = normalizeEmail(body?.email);
    if (!email) return jsonError("Enter a valid email address", 422);
    const userId = store.usersByEmail.get(email);
    if (userId) {
      const token = crypto.randomBytes(24).toString("base64url");
      store.resetTokens.set(token, { userId, expiresAt: Date.now() + 30 * 60_000 });
    }
    return NextResponse.json(
      { message: "If an account exists for that email, password reset instructions will be sent." },
      { status: 202 },
    );
  }

  if (route === "/auth/password-reset/confirm" && method === "POST") {
    const body = await readJson<{ token?: string; password?: string; confirm_password?: string }>(request);
    const token = typeof body?.token === "string" ? body.token : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const confirm = typeof body?.confirm_password === "string" ? body.confirm_password : "";
    if (password.length < 12 || password !== confirm) {
      return jsonError("Passwords must match and be at least 12 characters.", 422);
    }
    const record = store.resetTokens.get(token);
    if (!record || record.expiresAt < Date.now()) {
      return jsonError("Reset link is invalid or expired.", 400);
    }
    store.resetTokens.delete(token);
    const user = store.users.get(record.userId);
    if (!user) return jsonError("Reset link is invalid or expired.", 400);
    user.passwordHash = hashPassword(password);
    user.sessionVersion += 1;
    persistStore();
    return NextResponse.json({ message: "Password updated. Sign in with your new password." });
  }

  // --- Authenticated Routes ---
  const user = authenticate(request);
  if (!user) {
    return jsonError("Not authenticated", 401);
  }

  if (route === "/auth/me" && method === "GET") {
    return NextResponse.json(publicUser(user));
  }

  if (route === "/auth/logout" && method === "POST") {
    user.sessionVersion += 1;
    const response = new NextResponse(null, { status: 204 });
    clearAuthCookies(response, request);
    return response;
  }

  // --- Conversations ---
  if (route === "/conversations" && method === "GET") {
    const list = Array.from(store.conversations.values())
      .filter((c) => c.userId === user.id)
      .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
      .map(({ userId: _u, ...rest }) => rest);
    return NextResponse.json(list);
  }

  if (route === "/conversations" && method === "POST") {
    const body = await readJson<{ title?: string }>(request);
    const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim().slice(0, 160) : "New conversation";
    const now = new Date().toISOString();
    const conv = { id: crypto.randomUUID(), userId: user.id, title, created_at: now, updated_at: now };
    store.conversations.set(conv.id, conv);
    store.messages.set(conv.id, []);
    persistStore();
    const { userId: _u, ...rest } = conv;
    return NextResponse.json(rest, { status: 201 });
  }

  const convMatch = route.match(/^\/conversations\/([^/]+)(?:\/(messages|regenerate))?$/);
  if (convMatch) {
    const convId = decodeURIComponent(convMatch[1]);
    const sub = convMatch[2];
    const conv = store.conversations.get(convId);
    if (!conv || conv.userId !== user.id) {
      return jsonError("Conversation not found", 404);
    }

    if (!sub && method === "PATCH") {
      const body = await readJson<{ title?: string }>(request);
      const title = typeof body?.title === "string" ? body.title.trim().slice(0, 160) : "";
      if (!title) return jsonError("Title cannot be empty", 422);
      conv.title = title;
      conv.updated_at = new Date().toISOString();
      persistStore();
      const { userId: _u, ...rest } = conv;
      return NextResponse.json(rest);
    }

    if (!sub && method === "DELETE") {
      store.conversations.delete(convId);
      store.messages.delete(convId);
      persistStore();
      return new NextResponse(null, { status: 204 });
    }

    if (sub === "messages" && method === "GET") {
      const msgs = (store.messages.get(convId) ?? []).map(({ conversationId: _c, ...rest }) => rest);
      return NextResponse.json(msgs);
    }

    if ((sub === "messages" || sub === "regenerate") && method === "POST") {
      const list = store.messages.get(convId) ?? [];
      let prompt = "";
      let documentIds: string[] = [];

      if (sub === "messages") {
        const body = await readJson<{ content?: string; document_ids?: string[] }>(request);
        prompt = typeof body?.content === "string" ? body.content.trim() : "";
        documentIds = Array.isArray(body?.document_ids)
          ? body.document_ids.filter((id): id is string => typeof id === "string")
          : [];
        if (!prompt) return jsonError("Message cannot be empty", 422);
        if (conv.title === "New conversation") {
          conv.title = prompt.slice(0, 70);
        }
        const attachedSources: Source[] = documentIds
          .map((docId) => store.documents.get(docId))
          .filter((doc): doc is NonNullable<typeof doc> => Boolean(doc && doc.userId === user.id))
          .map((doc) => ({
            document_id: doc.id,
            filename: doc.filename,
            excerpt: doc.content.slice(0, 280),
            score: 1,
          }));
        list.push({
          id: crypto.randomUUID(),
          conversationId: convId,
          role: "user",
          content: prompt,
          sources: attachedSources,
          created_at: new Date().toISOString(),
        });
      } else {
        const last = list.at(-1);
        if (!last) return jsonError("There is no user message to regenerate", 409);
        if (last.role === "assistant") {
          list.pop();
        }
        const lastUser = [...list].reverse().find((m) => m.role === "user");
        if (!lastUser) return jsonError("There is no user message to regenerate", 409);
        prompt = lastUser.content;
        documentIds = lastUser.sources.map((s) => s.document_id);
      }

      const attachedSources: Source[] = documentIds
        .map((docId) => store.documents.get(docId))
        .filter((doc): doc is NonNullable<typeof doc> => Boolean(doc && doc.userId === user.id))
        .map((doc) => ({
          document_id: doc.id,
          filename: doc.filename,
          excerpt: doc.content.slice(0, 280),
          score: 1,
        }));
      const searchedSources = searchDocumentsForUser(user.id, prompt, 4);
      const mergedSources = [...attachedSources];
      for (const src of searchedSources) {
        if (!mergedSources.some((existing) => existing.document_id === src.document_id)) {
          mergedSources.push(src);
        }
      }

      const userMemories = Array.from(store.memories.values())
        .filter((m) => m.userId === user.id)
        .map((m) => m.content);

      const history = list.slice(-12).map((m) => ({ role: m.role, content: m.content }));
      const systemPrompt = [
        "You are a private personal AI assistant.",
        `Response style preference: ${user.preferences.response_style}.`,
        userMemories.length ? `Saved user memories:\n- ${userMemories.join("\n- ")}` : "",
        mergedSources.length
          ? `Relevant knowledge base excerpts:\n${mergedSources.map((s) => `[${s.filename}]: ${s.excerpt}`).join("\n")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      let replyText: string;
      try {
        replyText = await generateAssistantText({
          modelId: user.preferences.model_id,
          systemPrompt,
          history,
          sources: mergedSources,
          memories: userMemories,
          responseStyle: user.preferences.response_style,
        });
      } catch (reason) {
        if (reason instanceof LlmProviderError) {
          return jsonError({ code: reason.code, message: reason.message }, reason.status);
        }
        return jsonError("The model request failed. Check your provider configuration and retry.", 502);
      }

      conv.updated_at = new Date().toISOString();
      store.messages.set(convId, list);

      return buildSseStream(mergedSources, replyText, () => {
        list.push({
          id: crypto.randomUUID(),
          conversationId: convId,
          role: "assistant",
          content: replyText,
          sources: mergedSources,
          created_at: new Date().toISOString(),
        });
        conv.updated_at = new Date().toISOString();
        store.messages.set(convId, list);
        persistStore();
      });
    }
  }

  // --- Single-turn Chat ---
  if (route === "/chat" && method === "POST") {
    const body = await readJson<{ message?: string; history?: { role: "user" | "assistant"; content: string }[] }>(request);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) return jsonError("Enter a valid message", 422);
    const history = [...(body?.history ?? []), { role: "user" as const, content: message }];
    const activeModel = user.preferences.model_id || (await getDefaultModelId());
    try {
      const reply = await generateAssistantText({
        modelId: activeModel,
        systemPrompt: "You are a helpful AI assistant. Give clear, accurate and useful answers.",
        history,
      });
      return NextResponse.json({ reply, model: activeModel });
    } catch (reason) {
      if (reason instanceof LlmProviderError) {
        return jsonError({ code: reason.code, message: reason.message }, reason.status);
      }
      return jsonError("The model request failed. Check your provider configuration and retry.", 502);
    }
  }

  // --- Memories ---
  if (route === "/memories" && method === "GET") {
    const list = Array.from(store.memories.values())
      .filter((m) => m.userId === user.id)
      .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
      .map(({ userId: _u, ...rest }) => rest);
    return NextResponse.json(list);
  }

  if (route === "/memories" && method === "POST") {
    const body = await readJson<{ content?: string; source?: string | null }>(request);
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    if (!content) return jsonError("Memory cannot be empty", 422);
    const now = new Date().toISOString();
    const memory = {
      id: crypto.randomUUID(),
      userId: user.id,
      content: content.slice(0, 2000),
      source: typeof body?.source === "string" && body.source.trim() ? body.source.trim().slice(0, 160) : null,
      created_at: now,
      updated_at: now,
    };
    store.memories.set(memory.id, memory);
    persistStore();
    const { userId: _u, ...rest } = memory;
    return NextResponse.json(rest, { status: 201 });
  }

  const memMatch = route.match(/^\/memories\/([^/]+)$/);
  if (memMatch) {
    const memId = decodeURIComponent(memMatch[1]);
    const memory = store.memories.get(memId);
    if (!memory || memory.userId !== user.id) return jsonError("Memory not found", 404);
    if (method === "PATCH") {
      const body = await readJson<{ content?: string }>(request);
      const content = typeof body?.content === "string" ? body.content.trim() : "";
      if (!content) return jsonError("Memory cannot be empty", 422);
      memory.content = content.slice(0, 2000);
      memory.updated_at = new Date().toISOString();
      persistStore();
      const { userId: _u, ...rest } = memory;
      return NextResponse.json(rest);
    }
    if (method === "DELETE") {
      store.memories.delete(memId);
      persistStore();
      return new NextResponse(null, { status: 204 });
    }
  }

  // --- Documents ---
  if (route === "/documents" && method === "GET") {
    const list = Array.from(store.documents.values())
      .filter((d) => d.userId === user.id)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .map((d) => ({ id: d.id, filename: d.filename, created_at: d.created_at }));
    return NextResponse.json(list);
  }

  if (route === "/documents" && method === "POST") {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("Upload a valid file", 422);
    }
    const filename = file.name.replace(/\\/g, "/").split("/").pop()?.trim() || "document.txt";
    const buffer = Buffer.from(await file.arrayBuffer());
    const { content, imageMimeType } = extractReadableText(filename, buffer);
    const doc = {
      id: crypto.randomUUID(),
      userId: user.id,
      filename: filename.slice(0, 255),
      content,
      chunks: chunkText(content),
      imageBase64: imageMimeType ? buffer.toString("base64") : undefined,
      imageMimeType,
      created_at: new Date().toISOString(),
    };
    store.documents.set(doc.id, doc);
    persistStore();
    return NextResponse.json({ id: doc.id, filename: doc.filename, created_at: doc.created_at }, { status: 201 });
  }

  if (route === "/documents/search" && method === "POST") {
    const body = await readJson<{ query?: string; limit?: number }>(request);
    const query = typeof body?.query === "string" ? body.query.trim() : "";
    if (!query) return jsonError("Search query cannot be empty", 422);
    const limit = typeof body?.limit === "number" ? Math.min(10, Math.max(1, body.limit)) : 5;
    return NextResponse.json(searchDocumentsForUser(user.id, query, limit));
  }

  if (route === "/documents/export/docx" && method === "POST") {
    const body = await readJson<{ title?: string; content?: string }>(request);
    const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim() : "Document analysis";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    if (!content) return jsonError("Provide content to export.", 422);
    const docx = buildDocx(linesToDocxPayload(title, content));
    return new NextResponse(new Uint8Array(docx), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": 'attachment; filename="assistant-analysis.docx"',
      },
    });
  }

  const docMatch = route.match(/^\/documents\/([^/]+)(?:\/(reindex|convert\/docx))?$/);
  if (docMatch) {
    const docId = decodeURIComponent(docMatch[1]);
    const sub = docMatch[2];
    const doc = store.documents.get(docId);
    if (!doc || doc.userId !== user.id) return jsonError("Document not found", 404);

    if (!sub && method === "DELETE") {
      store.documents.delete(docId);
      persistStore();
      return new NextResponse(null, { status: 204 });
    }
    if (sub === "reindex" && method === "POST") {
      doc.chunks = chunkText(doc.content);
      persistStore();
      return NextResponse.json({ id: doc.id, filename: doc.filename, created_at: doc.created_at });
    }
    if (sub === "convert/docx" && method === "POST") {
      const title = doc.filename.replace(/\.[^.]+$/, "") || "Converted document";
      const docx = buildDocx(linesToDocxPayload(title, doc.content));
      return new NextResponse(new Uint8Array(docx), {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${title.replace(/[^A-Za-z0-9_-]+/g, "-") || "converted"}.docx"`,
        },
      });
    }
  }

  // --- Settings ---
  if (route === "/settings" && method === "GET") {
    return NextResponse.json(user.preferences);
  }

  if (route === "/settings/models" && method === "GET") {
    const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";
    const result = await listAvailableModels(forceRefresh);
    return NextResponse.json(result);
  }

  if (route === "/settings" && method === "PUT") {
    const body = await readJson<Partial<AssistantSettings>>(request);
    const timezone = typeof body?.timezone === "string" && body.timezone.trim() ? body.timezone.trim() : user.preferences.timezone;
    if (!isValidTimezone(timezone)) {
      return jsonError("Use a valid IANA time zone, such as Asia/Kolkata", 422);
    }
    const enabledTools = Array.isArray(body?.enabled_tools)
      ? body.enabled_tools.filter((name): name is string => typeof name === "string" && (TOOL_NAMES as readonly string[]).includes(name))
      : user.preferences.enabled_tools;
    const responseStyle =
      body?.response_style === "concise" || body?.response_style === "detailed" || body?.response_style === "clear"
        ? body.response_style
        : user.preferences.response_style;
    user.preferences = {
      model_id: typeof body?.model_id === "string" && body.model_id.trim() ? body.model_id.trim() : null,
      response_style: responseStyle,
      timezone,
      enabled_tools: [...new Set(enabledTools)],
    };
    persistStore();
    return NextResponse.json(user.preferences);
  }

  // --- Tools ---
  if (route === "/tools" && method === "GET") {
    const enabled = new Set(user.preferences.enabled_tools);
    return NextResponse.json({
      tools: getToolDefinitions().filter((tool) => enabled.has(tool.name)),
    });
  }

  if (route === "/tools/image-generation" && method === "POST") {
    const body = await readJson<{ prompt?: string }>(request);
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) return jsonError("Describe the image you want to generate.", 422);
    const png = buildPreviewPng(prompt);
    return new NextResponse(new Uint8Array(png), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
      },
    });
  }

  if (route === "/tools/document-generation/generate" && method === "POST") {
    const body = await readJson<{ kind?: "document" | "spreadsheet"; prompt?: string }>(request);
    const kind = body?.kind === "spreadsheet" ? "spreadsheet" : "document";
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (prompt.length < 12) return jsonError("Prompt must be at least 12 characters.", 422);
    const result = await generateStructuredArtifact(kind, prompt, user.preferences.model_id);
    return NextResponse.json(result);
  }

  if (route === "/tools/document-generation/export/word" && method === "POST") {
    const body = await readJson<{ document?: DocxPayload }>(request);
    if (!body?.document?.title) return jsonError("Invalid document payload.", 422);
    const docx = buildDocx(body.document);
    return new NextResponse(new Uint8Array(docx), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Cache-Control": "no-store",
      },
    });
  }

  if (route === "/tools/document-generation/export/spreadsheet" && method === "POST") {
    const body = await readJson<{ spreadsheet?: XlsxPayload }>(request);
    if (!body?.spreadsheet?.title) return jsonError("Invalid spreadsheet payload.", 422);
    const xlsx = buildXlsx(body.spreadsheet);
    return new NextResponse(new Uint8Array(xlsx), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Cache-Control": "no-store",
      },
    });
  }

  const toolMatch = route.match(/^\/tools\/([^/]+)$/);
  if (toolMatch && method === "POST") {
    const name = decodeURIComponent(toolMatch[1]);
    if (!user.preferences.enabled_tools.includes(name)) {
      return jsonError("This tool is disabled in Settings", 403);
    }
    const body = (await readJson<Record<string, unknown>>(request)) ?? {};
    try {
      if (name === "calculator") {
        const expression = typeof body.expression === "string" ? body.expression : "";
        return NextResponse.json({ expression, result: evaluateArithmetic(expression) });
      }
      if (name === "current_time") {
        const timezone = typeof body.timezone === "string" && body.timezone.trim() ? body.timezone.trim() : user.preferences.timezone;
        return NextResponse.json(formatTimeInZone(timezone));
      }
      if (name === "document_search") {
        const query = typeof body.query === "string" ? body.query.trim() : "";
        if (!query) return jsonError("Search query cannot be empty", 422);
        return NextResponse.json({ query, results: searchDocumentsForUser(user.id, query, 5) });
      }
      return jsonError("Tool is not available", 404);
    } catch (reason) {
      return jsonError(reason instanceof Error ? reason.message : "Tool execution failed", 422);
    }
  }

  // --- Account ---
  if (route === "/account/export" && method === "GET") {
    const userConversations = Array.from(store.conversations.values()).filter((c) => c.userId === user.id);
    const exportedMessages = userConversations.flatMap((conv) =>
      (store.messages.get(conv.id) ?? []).map((msg) => ({
        conversation_id: conv.id,
        role: msg.role,
        content: msg.content,
        sources: msg.sources,
        created_at: msg.created_at,
      })),
    );
    return NextResponse.json({
      user: publicUser(user),
      preferences: user.preferences,
      conversations: userConversations.map((c) => ({ id: c.id, title: c.title, created_at: c.created_at })),
      messages: exportedMessages,
      call_sessions: Array.from(store.callSessions.values())
        .filter((s) => s.userId === user.id)
        .map(stripCallEntryUser),
      memories: Array.from(store.memories.values())
        .filter((m) => m.userId === user.id)
        .map((m) => ({ id: m.id, content: m.content, source: m.source, created_at: m.created_at })),
      documents: Array.from(store.documents.values())
        .filter((d) => d.userId === user.id)
        .map((d) => ({ id: d.id, filename: d.filename, content: d.content, created_at: d.created_at })),
    });
  }

  if (route === "/account" && method === "DELETE") {
    const body = await readJson<{ password?: string }>(request);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!verifyPassword(password, user.passwordHash)) {
      return jsonError("Password confirmation failed", 401);
    }
    deleteUserAccount(user.id);
    const response = new NextResponse(null, { status: 204 });
    clearAuthCookies(response, request);
    return response;
  }

  // --- Voice ---
  if (route === "/voice/voices" && method === "GET") {
    return NextResponse.json({
      languages: ["en-US", "en-GB", "es-ES", "fr-FR", "de-DE"],
      voices: [
        { id: "en-US-standard-1", language: "en-US", label: "English (US) · Clear" },
        { id: "en-US-standard-2", language: "en-US", label: "English (US) · Warm" },
        { id: "en-GB-standard-1", language: "en-GB", label: "English (UK) · Clear" },
        { id: "es-ES-standard-1", language: "es-ES", label: "Spanish · Clear" },
        { id: "fr-FR-standard-1", language: "fr-FR", label: "French · Clear" },
        { id: "de-DE-standard-1", language: "de-DE", label: "German · Clear" },
      ],
    });
  }

  if (route === "/voice/transcribe" && method === "POST") {
    return NextResponse.json({
      text: "Audio recording captured in preview mode. Edit this transcript or configure NVIDIA ASR credentials for cloud speech-to-text.",
    });
  }

  if (route === "/voice/cleanup" && method === "POST") {
    const body = await readJson<{ text?: string }>(request);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text) return jsonError("Transcript must contain valid text", 422);
    const normalized = text.replace(/\s+/g, " ");
    const capitalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
    const punctuated = /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
    return NextResponse.json({ text: punctuated });
  }

  if (route === "/voice/reply" && method === "POST") {
    const body = await readJson<{ text?: string; history?: { question: string; reply: string }[] }>(request);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text) return jsonError("Question cannot be empty", 422);
    const history = (body?.history ?? []).flatMap((turn) => [
      { role: "user" as const, content: turn.question },
      { role: "assistant" as const, content: turn.reply },
    ]);
    history.push({ role: "user" as const, content: text });
    try {
      const reply = await generateAssistantText({
        modelId: user.preferences.model_id,
        systemPrompt:
          "You are a voice assistant. Answer naturally in the speaker's language. Give clear answers that are easy to listen to.",
        history,
        responseStyle: user.preferences.response_style,
      });
      return NextResponse.json({ reply });
    } catch (reason) {
      if (reason instanceof LlmProviderError) {
        return jsonError({ code: reason.code, message: reason.message }, reason.status);
      }
      return jsonError("Voice reply model request failed.", 502);
    }
  }

  if (route === "/voice/synthesize" && method === "POST") {
    const wav = buildWavAudio();
    return new NextResponse(new Uint8Array(wav), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // --- Call Sessions ---
  if (route === "/call-sessions" && method === "GET") {
    const list = Array.from(store.callSessions.values())
      .filter((s) => s.userId === user.id)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .map(callSummaryOf);
    return NextResponse.json(list);
  }

  if (route === "/call-sessions" && method === "POST") {
    const body = await readJson<{
      id?: string;
      title?: string;
      company?: string;
      mode?: CallMode;
      brief?: string;
      save_transcript?: boolean;
    }>(request);
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) return jsonError("Title is required", 422);
    const sessionId = typeof body?.id === "string" && body.id ? body.id : crypto.randomUUID();
    const existing = store.callSessions.get(sessionId);
    if (existing) {
      if (existing.userId !== user.id) return jsonError("Call session not found.", 404);
      return NextResponse.json(callSummaryOf(existing));
    }
    const mode: CallMode = body?.mode === "regular" || body?.mode === "mock" ? body.mode : "interview";
    const session: CallSessionRecord = {
      id: sessionId,
      userId: user.id,
      title: title.slice(0, 160),
      company: typeof body?.company === "string" ? body.company.trim().slice(0, 120) : "",
      mode,
      state: "ready",
      save_transcript: body?.save_transcript !== false,
      created_at: new Date().toISOString(),
      started_at: null,
      ended_at: null,
      brief: typeof body?.brief === "string" ? body.brief.trim().slice(0, 4000) : "",
      entries: [],
    };
    store.callSessions.set(session.id, session);
    persistStore();
    return NextResponse.json(callSummaryOf(session), { status: 201 });
  }

  const callMatch = route.match(/^\/call-sessions\/([^/]+)(?:\/(start|end|entries|assist))?$/);
  if (callMatch) {
    const sessionId = decodeURIComponent(callMatch[1]);
    const action = callMatch[2];
    const session = store.callSessions.get(sessionId);
    if (!session || session.userId !== user.id) {
      return jsonError("Call session not found.", 404);
    }

    if (!action && method === "GET") {
      return NextResponse.json(stripCallEntryUser(session));
    }

    if (action === "start" && method === "POST") {
      if (session.state !== "ready") return jsonError(`A ${session.state} session cannot be started.`, 409);
      session.state = "live";
      session.started_at = new Date().toISOString();
      persistStore();
      return NextResponse.json(callSummaryOf(session));
    }

    if (action === "end" && method === "POST") {
      if (session.state !== "live") return jsonError(`A ${session.state} session cannot be ended.`, 409);
      session.state = "ended";
      session.ended_at = new Date().toISOString();
      persistStore();
      return NextResponse.json(callSummaryOf(session));
    }

    if (action === "entries" && method === "POST") {
      if (session.state !== "live") return jsonError("This call is no longer live.", 409);
      if (!session.save_transcript) return jsonError("Transcript storage is turned off for this call.", 409);
      const body = await readJson<{ id?: string; kind?: "microphone" | "tab"; text?: string }>(request);
      const kind = body?.kind === "tab" ? "tab" : "microphone";
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      if (!text) return jsonError("Text cannot be empty.", 422);
      const entry = createCallEntry(kind, text, null, body?.id);
      if (!session.entries.some((e) => e.id === entry.id)) {
        session.entries.push(entry);
      }
      persistStore();
      return NextResponse.json(entry);
    }

    if (action === "assist" && method === "POST") {
      if (session.state !== "live") return jsonError("Start or join a live call to use the assistant.", 409);
      const body = await readJson<{
        id?: string;
        action?: CallAction;
        text?: string;
        context?: { text: string; reply: string }[];
      }>(request);
      const assistAction: CallAction =
        body?.action === "chat" || body?.action === "mock" || body?.action === "screenshot" ? body.action : "answer";
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      if (!text) return jsonError("Question cannot be empty.", 422);
      const existingEntry = body?.id ? session.entries.find((e) => e.id === body.id) : undefined;
      if (existingEntry) return NextResponse.json(existingEntry);

      const history = [
        {
          role: "user" as const,
          content: `Session background\nRole or topic: ${session.title}\nCompany: ${session.company}\nNotes: ${session.brief}`,
        },
        ...(session.save_transcript ? session.entries.slice(-12) : body?.context ?? []).flatMap((item) => [
          { role: "user" as const, content: item.text },
          ...(item.reply ? [{ role: "assistant" as const, content: item.reply }] : []),
        ]),
        { role: "user" as const, content: text },
      ];

      const instructionsByAction: Record<CallAction, string> = {
        mock: "Act as a practice interviewer. Ask one concrete question appropriate to the role.",
        answer:
          session.mode === "mock"
            ? "Give concise feedback on the candidate's response and one follow-up question."
            : "Suggest a concise, accurate response to the latest call question.",
        chat: "Answer the participant's follow-up using the context of this call.",
        screenshot: "Analyze the supplied screenshot context and answer clearly.",
      };

      let reply: string;
      try {
        reply = await generateAssistantText({
          modelId: user.preferences.model_id,
          systemPrompt: instructionsByAction[assistAction],
          history,
          responseStyle: user.preferences.response_style,
        });
      } catch (reason) {
        if (reason instanceof LlmProviderError) {
          return jsonError({ code: reason.code, message: reason.message }, reason.status);
        }
        return jsonError("Call assistant model request failed.", 502);
      }

      const entry = createCallEntry(assistAction, text, reply, body?.id);
      if (session.save_transcript) {
        session.entries.push(entry);
      }
      persistStore();
      return NextResponse.json(entry);
    }
  }

  // --- Trading Academy Routes ---
  if (route === "/academy/state" && method === "GET") {
    const state = getOrCreateAcademyState(user.id);
    return NextResponse.json(state);
  }

  if (route === "/academy/topics/toggle" && method === "POST") {
    const body = await readJson<{ topicId?: string; topicTitle?: string; completed?: boolean }>(request);
    const topicId = typeof body?.topicId === "string" ? body.topicId.trim() : "";
    if (!topicId) return jsonError("Topic ID is required.", 422);
    const state = getOrCreateAcademyState(user.id);
    const completed = Boolean(body?.completed);
    if (completed) {
      if (!state.completedTopics.includes(topicId)) state.completedTopics.push(topicId);
      state.revisionQueue = state.revisionQueue.filter((item) => item !== topicId);
    } else {
      state.completedTopics = state.completedTopics.filter((item) => item !== topicId);
    }
    recordStudyDay(state);
    state.recentActivity.unshift({
      id: crypto.randomUUID(),
      kind: "topic",
      title: body?.topicTitle?.trim() || topicId,
      detail: completed ? "Marked roadmap topic complete" : "Reopened roadmap topic for review",
      timestamp: new Date().toISOString(),
    });
    state.recentActivity = state.recentActivity.slice(0, 40);
    state.updatedAt = new Date().toISOString();
    persistStore();
    return NextResponse.json(state);
  }

  if (route === "/academy/chapters/toggle" && method === "POST") {
    const body = await readJson<{ chapterId?: string; chapterTitle?: string; completed?: boolean }>(request);
    const chapterId = typeof body?.chapterId === "string" ? body.chapterId.trim() : "";
    if (!chapterId) return jsonError("Chapter ID is required.", 422);
    const state = getOrCreateAcademyState(user.id);
    const completed = Boolean(body?.completed);
    if (completed) {
      if (!state.completedChapters.includes(chapterId)) state.completedChapters.push(chapterId);
    } else {
      state.completedChapters = state.completedChapters.filter((item) => item !== chapterId);
    }
    recordStudyDay(state);
    state.recentActivity.unshift({
      id: crypto.randomUUID(),
      kind: "book",
      title: body?.chapterTitle?.trim() || chapterId,
      detail: completed ? "Completed knowledge book chapter" : "Unmarked chapter completion",
      timestamp: new Date().toISOString(),
    });
    state.recentActivity = state.recentActivity.slice(0, 40);
    state.updatedAt = new Date().toISOString();
    persistStore();
    return NextResponse.json(state);
  }

  if (route === "/academy/candlesticks/toggle" && method === "POST") {
    const body = await readJson<{ patternId?: string; patternTitle?: string; mastered?: boolean }>(request);
    const patternId = typeof body?.patternId === "string" ? body.patternId.trim() : "";
    if (!patternId) return jsonError("Pattern ID is required.", 422);
    const state = getOrCreateAcademyState(user.id);
    const mastered = Boolean(body?.mastered);
    if (mastered) {
      if (!state.masteredCandlesticks.includes(patternId)) state.masteredCandlesticks.push(patternId);
    } else {
      state.masteredCandlesticks = state.masteredCandlesticks.filter((item) => item !== patternId);
    }
    recordStudyDay(state);
    state.recentActivity.unshift({
      id: crypto.randomUUID(),
      kind: "candlestick",
      title: body?.patternTitle?.trim() || patternId,
      detail: mastered ? "Confirmed candlestick anatomy & failure rules" : "Returned candlestick pattern to review",
      timestamp: new Date().toISOString(),
    });
    state.recentActivity = state.recentActivity.slice(0, 40);
    state.updatedAt = new Date().toISOString();
    persistStore();
    return NextResponse.json(state);
  }

  if (route === "/academy/quiz" && method === "POST") {
    const body = await readJson<{
      scope?: "roadmap" | "book" | "candlestick" | "lab";
      targetId?: string;
      title?: string;
      score?: number;
      total?: number;
      weakAreas?: string[];
    }>(request);
    const scope = body?.scope;
    const targetId = typeof body?.targetId === "string" ? body.targetId.trim() : "";
    const title = typeof body?.title === "string" ? body.title.trim() : targetId;
    const score = typeof body?.score === "number" && Number.isFinite(body.score) ? Math.max(0, Math.round(body.score)) : -1;
    const total = typeof body?.total === "number" && Number.isFinite(body.total) ? Math.max(1, Math.round(body.total)) : 0;
    if (!scope || !["roadmap", "book", "candlestick", "lab"].includes(scope) || !targetId || score < 0 || total < 1) {
      return jsonError("Provide valid quiz attempt data.", 422);
    }
    const clampedScore = Math.min(score, total);
    const now = new Date().toISOString();
    const state = getOrCreateAcademyState(user.id);
    const attempt: AcademyQuizAttempt = {
      id: crypto.randomUUID(),
      scope,
      targetId,
      title,
      score: clampedScore,
      total,
      weakAreas: Array.isArray(body?.weakAreas) ? body.weakAreas.filter((w): w is string => typeof w === "string").slice(0, 6) : [],
      completedAt: now,
    };
    state.quizHistory.unshift(attempt);
    state.quizHistory = state.quizHistory.slice(0, 80);
    if (scope === "lab") {
      state.labAttempts.unshift(attempt);
      state.labAttempts = state.labAttempts.slice(0, 80);
    }
    if (scope === "roadmap") {
      const prev = state.topicQuizScores[targetId];
      state.topicQuizScores[targetId] = {
        bestScore: prev ? Math.max(prev.bestScore, clampedScore) : clampedScore,
        total,
        lastAttemptAt: now,
      };
    }
    if (scope === "book") {
      const prev = state.chapterQuizScores[targetId];
      state.chapterQuizScores[targetId] = {
        bestScore: prev ? Math.max(prev.bestScore, clampedScore) : clampedScore,
        total,
        lastAttemptAt: now,
      };
    }
    const ratio = clampedScore / total;
    if (ratio < 0.7) {
      if (!state.revisionQueue.includes(targetId)) state.revisionQueue.unshift(targetId);
      state.revisionQueue = state.revisionQueue.slice(0, 15);
    } else if (ratio >= 0.8) {
      state.revisionQueue = state.revisionQueue.filter((item) => item !== targetId);
    }
    recordStudyDay(state);
    state.recentActivity.unshift({
      id: crypto.randomUUID(),
      kind: scope === "lab" ? "lab" : "quiz",
      title,
      detail: `Scored ${clampedScore}/${total} (${Math.round(ratio * 100)}%)`,
      timestamp: now,
    });
    state.recentActivity = state.recentActivity.slice(0, 40);
    state.updatedAt = now;
    persistStore();
    return NextResponse.json(state);
  }

  if (route === "/academy/journal" && method === "POST") {
    const body = await readJson<Partial<DemoJournalEntry>>(request);
    const pair = typeof body?.pair === "string" ? body.pair.trim().toUpperCase().slice(0, 20) : "";
    const direction = body?.direction === "short" ? "short" : "long";
    const timeframe = typeof body?.timeframe === "string" ? body.timeframe.trim().slice(0, 16) : "H1";
    const entryPrice = Number(body?.entryPrice);
    const exitPrice = Number(body?.exitPrice);
    const stopLoss = Number(body?.stopLoss);
    const takeProfit = Number(body?.takeProfit);
    const riskPercent = Number(body?.riskPercent);
    if (
      !pair ||
      !Number.isFinite(entryPrice) ||
      !Number.isFinite(exitPrice) ||
      !Number.isFinite(stopLoss) ||
      !Number.isFinite(takeProfit) ||
      !Number.isFinite(riskPercent) ||
      riskPercent <= 0 ||
      riskPercent > 100
    ) {
      return jsonError("Provide valid pair, price levels, and risk percentage (0.01 - 100%).", 422);
    }
    const stopDistance = Math.abs(entryPrice - stopLoss);
    if (stopDistance === 0) {
      return jsonError("Stop-loss price must differ from entry price so risk can be measured.", 422);
    }
    const rewardDistance = direction === "long" ? takeProfit - entryPrice : entryPrice - takeProfit;
    const realizedMove = direction === "long" ? exitPrice - entryPrice : entryPrice - exitPrice;
    const plannedRR = Number((rewardDistance / stopDistance).toFixed(2));
    const realizedR = Number((realizedMove / stopDistance).toFixed(2));
    const outcome: DemoJournalEntry["outcome"] = realizedR > 0.05 ? "win" : realizedR < -0.05 ? "loss" : "breakeven";
    const emotionTag: DemoJournalEntry["emotionTag"] =
      body?.emotionTag === "fomo" ||
      body?.emotionTag === "fearful" ||
      body?.emotionTag === "impatient" ||
      body?.emotionTag === "disciplined"
        ? body.emotionTag
        : "calm";

    const state = getOrCreateAcademyState(user.id);
    const entry: DemoJournalEntry = {
      id: crypto.randomUUID(),
      pair,
      direction,
      timeframe: timeframe || "H1",
      entryPrice,
      exitPrice,
      stopLoss,
      takeProfit,
      riskPercent: Number(riskPercent.toFixed(2)),
      plannedRR,
      realizedR,
      outcome,
      setup: typeof body?.setup === "string" && body.setup.trim() ? body.setup.trim().slice(0, 100) : "Price Action Setup",
      entryReason: typeof body?.entryReason === "string" ? body.entryReason.trim().slice(0, 800) : "",
      exitReason: typeof body?.exitReason === "string" ? body.exitReason.trim().slice(0, 800) : "",
      emotionalNote: typeof body?.emotionalNote === "string" ? body.emotionalNote.trim().slice(0, 800) : "",
      emotionTag,
      lessonLearned: typeof body?.lessonLearned === "string" ? body.lessonLearned.trim().slice(0, 800) : "",
      createdAt: new Date().toISOString(),
    };
    state.journalEntries.unshift(entry);
    state.journalEntries = state.journalEntries.slice(0, 300);
    recordStudyDay(state);
    state.recentActivity.unshift({
      id: crypto.randomUUID(),
      kind: "journal",
      title: `Demo journal: ${pair} (${direction.toUpperCase()})`,
      detail: `Recorded hypothetical ${realizedR >= 0 ? "+" : ""}${realizedR}R outcome`,
      timestamp: entry.createdAt,
    });
    state.recentActivity = state.recentActivity.slice(0, 40);
    state.updatedAt = entry.createdAt;
    persistStore();
    return NextResponse.json(state, { status: 201 });
  }

  const journalMatch = route.match(/^\/academy\/journal\/([^/]+)$/);
  if (journalMatch && method === "DELETE") {
    const entryId = decodeURIComponent(journalMatch[1]);
    const state = getOrCreateAcademyState(user.id);
    const before = state.journalEntries.length;
    state.journalEntries = state.journalEntries.filter((e) => e.id !== entryId);
    if (state.journalEntries.length === before) {
      return jsonError("Journal entry not found.", 404);
    }
    state.updatedAt = new Date().toISOString();
    persistStore();
    return NextResponse.json(state);
  }

  if (route === "/academy/preferences" && method === "PUT") {
    const body = await readJson<Partial<AcademyPreferences>>(request);
    const state = getOrCreateAcademyState(user.id);
    const currency = typeof body?.accountCurrency === "string" && body.accountCurrency.trim() ? body.accountCurrency.trim().toUpperCase().slice(0, 6) : state.preferences.accountCurrency;
    const risk = Number(body?.defaultRiskPercent);
    const goal = Number(body?.dailyGoalMinutes);
    const level = body?.experienceLevel === "intermediate" || body?.experienceLevel === "advanced" || body?.experienceLevel === "beginner"
      ? body.experienceLevel
      : state.preferences.experienceLevel;
    state.preferences = {
      accountCurrency: currency,
      defaultRiskPercent: Number.isFinite(risk) && risk >= 0.1 && risk <= 10 ? Number(risk.toFixed(2)) : state.preferences.defaultRiskPercent,
      dailyGoalMinutes: Number.isFinite(goal) && goal >= 5 && goal <= 360 ? Math.round(goal) : state.preferences.dailyGoalMinutes,
      experienceLevel: level,
    };
    state.updatedAt = new Date().toISOString();
    persistStore();
    return NextResponse.json(state);
  }

  if (route === "/academy/reset" && method === "POST") {
    const fresh = defaultAcademyState();
    store.academyStates.set(user.id, fresh);
    persistStore();
    return NextResponse.json(fresh);
  }

  if (route === "/academy/tutor" && method === "POST") {
    const body = await readJson<{
      message?: string;
      context?: {
        section?: string;
        topicTitle?: string;
        bookTitle?: string;
        candlestickTitle?: string;
        calculatorTitle?: string;
        labTitle?: string;
      };
      history?: { role: "user" | "assistant"; content: string }[];
    }>(request);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) return jsonError("Ask a trading education question first.", 422);

    const state = getOrCreateAcademyState(user.id);
    const searchedSources = searchDocumentsForUser(user.id, message, 4);
    const userMemories = Array.from(store.memories.values())
      .filter((m) => m.userId === user.id)
      .map((m) => m.content);

    const contextLabel = [
      body?.context?.section ? `Current section: ${body.context.section}` : "",
      body?.context?.topicTitle ? `Current roadmap topic: ${body.context.topicTitle}` : "",
      body?.context?.bookTitle ? `Current knowledge book: ${body.context.bookTitle}` : "",
      body?.context?.candlestickTitle ? `Current candlestick pattern: ${body.context.candlestickTitle}` : "",
      body?.context?.calculatorTitle ? `Current math calculator: ${body.context.calculatorTitle}` : "",
      body?.context?.labTitle ? `Current practice lab: ${body.context.labTitle}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const systemPrompt = [
      "You are the Personal AI Trading Academy Tutor for an individual Forex student learning from beginner to advanced level.",
      "STRICT EDUCATIONAL RULES:",
      "1. Never provide live trading signals, buy/sell calls, broker recommendations, automated bots, profit promises, or guaranteed outcomes.",
      "2. Never invent statistics, market quotes, historical price claims, or fake academic citations. Explicitly mention spread, slippage, transaction costs, and failure conditions.",
      "3. Teach for genuine analytical understanding, connecting concepts to risk management and probability.",
      "4. When explaining a trading concept, structure your answer clearly using numbered sections from this 10-part teaching framework where relevant:",
      "   1) Simple Explanation, 2) Detailed Mechanics, 3) Practical Forex Example, 4) Market Context, 5) Mathematical & Risk Perspective, 6) Visual / Chart Clues, 7) Common Mistakes, 8) Failure Conditions & Limitations, 9) Understanding Check (ask the student 1 thoughtful question), 10) Recommended Next Roadmap Topic.",
      `Student progress snapshot: ${state.completedTopics.length} roadmap topics completed, ${state.completedChapters.length} book chapters completed, ${state.masteredCandlesticks.length} candlestick patterns mastered, ${state.revisionQueue.length ? `weak/revision topics: ${state.revisionQueue.join(", ")}` : "no weak topics flagged yet"}.`,
      contextLabel ? `Active study context: ${contextLabel}` : "",
      userMemories.length ? `Student saved learning notes/memories:\n- ${userMemories.slice(0, 8).join("\n- ")}` : "",
      searchedSources.length
        ? `Relevant excerpts from student's uploaded study documents:\n${searchedSources.map((s) => `[${s.filename}]: ${s.excerpt}`).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const history = [...(body?.history ?? []).slice(-10), { role: "user" as const, content: message }];
    const activeModel = user.preferences.model_id || (await getDefaultModelId());
    let reply: string;
    if (activeModel === "workspace-assistant") {
      reply = buildOfflineTutorFallback(message, contextLabel, state.completedTopics.length, state.revisionQueue, searchedSources);
    } else {
      try {
        reply = await generateAssistantText({
          modelId: activeModel,
          systemPrompt,
          history,
          sources: searchedSources,
          memories: userMemories,
          responseStyle: user.preferences.response_style,
        });
      } catch (reason) {
        if (reason instanceof LlmProviderError) {
          return jsonError({ code: reason.code, message: reason.message }, reason.status);
        }
        return jsonError("AI Trading Tutor model request failed.", 502);
      }
    }

    recordStudyDay(state);
    state.recentActivity.unshift({
      id: crypto.randomUUID(),
      kind: "tutor",
      title: message.slice(0, 64),
      detail: contextLabel || "AI Trading Tutor study session",
      timestamp: new Date().toISOString(),
    });
    state.recentActivity = state.recentActivity.slice(0, 40);
    state.updatedAt = new Date().toISOString();
    persistStore();

    return NextResponse.json({
      reply,
      sources: searchedSources,
      model: activeModel,
      state,
    });
  }

  return jsonError(`Unsupported endpoint: ${method} ${route}`, 404);
}

function buildOfflineTutorFallback(
  question: string,
  contextLabel: string,
  completedCount: number,
  revisionQueue: string[],
  sources: Source[],
): string {
  const lower = question.toLowerCase();
  const isSignalRequest = /\b(buy|sell|signal|entry now|will eur|predict|guaranteed profit)\b/.test(lower);
  if (isSignalRequest) {
    return [
      "### Educational Boundary Notice",
      "I am your **Personal AI Trading Tutor**, not a signal service or broker. I cannot tell you when to buy or sell a live currency pair, nor predict future prices.",
      "",
      "### How to Analyze This Yourself",
      "1. **Market Structure**: Check the higher timeframe (Daily / H4) for higher highs/higher lows or lower highs/lower lows.",
      "2. **Key Levels & Liquidity**: Mark major support/resistance zones and prior session highs/lows.",
      "3. **Risk First**: Define your invalidation point (stop-loss) first, then verify position size keeps account risk within 0.5%–2%.",
      "4. **Cost Awareness**: Account for bid-ask spread and potential slippage before assuming a setup has positive expected value.",
    ].join("\n");
  }

  const lines = [
    `### 1. Simple Explanation`,
    `Your question asks about **"${question.slice(0, 140)}"**${contextLabel ? ` (${contextLabel})` : ""}. In Forex education, every concept exists to describe how buyers and sellers transfer liquidity across price levels—never to guarantee a future outcome.`,
    "",
    `### 2. Detailed Mechanics & Market Context`,
    `- **Price Movement Driver**: Currency pairs move when order flow absorbs resting liquidity at key price zones, shaped by session volume (London/New York overlap) and macroeconomic expectations.`,
    `- **Confirmation Matters**: A single candle or indicator reading without structural context (trend, support/resistance, and volatility) carries a high false-signal rate.`,
    "",
    `### 3. Mathematical & Risk Perspective`,
    `- Always link analysis to **Expected Value**: $\\text{EV} = (W \\times \\bar{W}) - ((1 - W) \\times \\bar{L})$.`,
    `- Even a well-formed technical pattern fails frequently; survival depends on limiting risk per trade (commonly 1% or less) and sizing lots strictly from stop-loss distance.`,
    "",
    `### 4. Common Mistakes & Failure Conditions`,
    `- Ignoring spread widening during low-liquidity hours or news releases.`,
    `- Confusing an educational sample setup with a prediction.`,
    `- Entering before a candle closes and confirms rejection or breakout acceptance.`,
    "",
    `### 5. Understanding Check`,
    `Before moving on (you have completed **${completedCount}** roadmap topics${revisionQueue.length ? `, with **${revisionQueue.length}** queued for revision` : ""}): **Where would your structural invalidation (stop-loss) sit for the scenario you're studying, and why?**`,
  ];

  if (sources.length) {
    lines.push("", "### Referenced Knowledge Base Excerpts");
    for (const src of sources) {
      lines.push(`- **${src.filename}**: ${src.excerpt.slice(0, 180)}...`);
    }
  }
  return lines.join("\n");
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handleRequest(request, context);
}
