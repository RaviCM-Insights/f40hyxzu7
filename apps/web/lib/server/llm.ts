import crypto from "node:crypto";
import { getServerEnv } from "@/lib/server/env";
import type { Source } from "@/types";

export interface LlmMessage {
  role: "user" | "assistant";
  content: string;
}

export type ProviderId =
  | "gemini"
  | "google"
  | "openai"
  | "nvidia"
  | "iteracompute"
  | "freellmapi"
  | "omniroute";

export interface AvailableModelsResult {
  models: string[];
  warnings: string[];
  configuredProviders: ProviderId[];
}

export class LlmProviderError extends Error {
  status: number;
  code: string;

  constructor(code: string, message: string, status = 502) {
    super(message);
    this.name = "LlmProviderError";
    this.code = code;
    this.status = status;
  }
}

interface ProviderRuntimeConfig {
  id: ProviderId;
  label: string;
  kind: "gemini-native" | "openai-compatible";
  keys: string[];
  baseUrl: string;
  configuredModels: string[];
  fallbackModels: string[];
  explicitlyConfigured: boolean;
}

function hasFileEnv(...names: string[]): boolean {
  // Distinguish container-injected process.env defaults from explicit env vars
  for (const name of names) {
    if (getServerEnv(name)?.trim()) return true;
  }
  return false;
}

function splitEnvKeys(...names: string[]): string[] {
  const keys: string[] = [];
  for (const name of names) {
    const raw = getServerEnv(name);
    if (!raw) continue;
    for (const part of raw.split(/[\r\n;,]+/)) {
      const key = part.trim();
      if (key && !keys.includes(key)) {
        keys.push(key);
      }
    }
  }
  return keys.slice(0, 10);
}

function providerBaseUrl(envName: string, fallback: string): string {
  const configured = getServerEnv(envName)?.trim();
  return (configured || fallback).replace(/\/+$/, "");
}

function getMaxOutputTokens(): number {
  const raw = Number(getServerEnv("LLM_MAX_OUTPUT_TOKENS"));
  if (!Number.isFinite(raw) || raw < 64) return 2048;
  return Math.min(8192, Math.round(raw));
}

function isLikelyChatModel(providerId: ProviderId, modelId: string, supportedEndpoints?: string[]): boolean {
  if (Array.isArray(supportedEndpoints) && supportedEndpoints.length > 0) {
    if (!supportedEndpoints.some((ep) => ep.includes("chat/completions"))) {
      return false;
    }
  }
  if (providerId === "nvidia") {
    if (/(embed|nvclip|rerank|nemoretriever|nemoguard|safety-guard|gliner|pii|detector|translate|decision)/i.test(modelId)) {
      return false;
    }
  }
  if (providerId === "openai") {
    if (/^(text-embedding|tts-|whisper-|dall-e|omni-moderation|babbage|davinci)/i.test(modelId)) {
      return false;
    }
  }
  return true;
}

const PREFERRED_NVIDIA_CHAT_MODELS = [
  "nvidia/nemotron-3.5-lightning-30b-a3b",
  "qwen/qwen4-35b-a3b",
  "moonshotai/kimi-k3.1-pro",
  "minimaxai/minimax-m3.1-flash",
  "google/gemma-3-12b-it",
  "meta/llama-3.1-70b-instruct",
];

function getProviderConfigs(): ProviderRuntimeConfig[] {
  const geminiDirectKeys = splitEnvKeys("GEMINI_API_KEY");
  const googleKeys = splitEnvKeys("GOOGLE_API_KEY", "GOOGLE_API_KEYS");
  const geminiBaseUrl = providerBaseUrl("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta");
  const googleBaseUrl = providerBaseUrl("GOOGLE_BASE_URL", "https://generativelanguage.googleapis.com/v1beta/openai");

  const nvidiaModel = getServerEnv("NVIDIA_MODEL")?.trim();
  const nvidiaVisionModel = getServerEnv("NVIDIA_VISION_MODEL")?.trim();
  const iteraModel = getServerEnv("ITERACOMPUTE_MODEL")?.trim();

  const configs: ProviderRuntimeConfig[] = [];

  const nvidiaKeys = splitEnvKeys("NVIDIA_API_KEY", "NVIDIA_API_KEYS");
  if (nvidiaKeys.length > 0) {
    const configuredModels = [
      ...(nvidiaModel ? [nvidiaModel] : []),
      ...(nvidiaVisionModel ? [nvidiaVisionModel] : []),
    ];
    configs.push({
      id: "nvidia",
      label: "NVIDIA",
      kind: "openai-compatible",
      keys: nvidiaKeys,
      baseUrl: providerBaseUrl("NVIDIA_BASE_URL", "https://integrate.api.nvidia.com/v1"),
      configuredModels,
      fallbackModels: [...new Set([...configuredModels, ...PREFERRED_NVIDIA_CHAT_MODELS])],
      explicitlyConfigured: true,
    });
  }

  const openaiKeys = splitEnvKeys("OPENAI_API_KEY", "OPENAI_API_KEYS");
  if (openaiKeys.length > 0) {
    configs.push({
      id: "openai",
      label: "OpenAI",
      kind: "openai-compatible",
      keys: openaiKeys,
      baseUrl: providerBaseUrl("OPENAI_BASE_URL", "https://api.openai.com/v1"),
      configuredModels: [],
      fallbackModels: ["gpt-4o-mini", "gpt-4o"],
      explicitlyConfigured: true,
    });
  }

  if (googleKeys.length > 0) {
    const isOpenAiEndpoint = googleBaseUrl.includes("/openai");
    configs.push({
      id: "google",
      label: "Google",
      kind: isOpenAiEndpoint ? "openai-compatible" : "gemini-native",
      keys: googleKeys,
      baseUrl: googleBaseUrl,
      configuredModels: [],
      fallbackModels: ["gemini-2.5-flash", "gemini-2.5-pro"],
      explicitlyConfigured: true,
    });
  }

  if (geminiDirectKeys.length > 0) {
    configs.push({
      id: "gemini",
      label: "Gemini",
      kind: "gemini-native",
      keys: geminiDirectKeys,
      baseUrl: geminiBaseUrl,
      configuredModels: [],
      fallbackModels: ["gemini-2.5-flash", "gemini-2.5-pro"],
      explicitlyConfigured: hasFileEnv("GEMINI_API_KEY") && !process.env.GEMINI_API_KEY,
    });
  }

  const iteraKeys = splitEnvKeys("ITERACOMPUTE_API_KEY", "ITERACOMPUTE_API_KEYS");
  if (iteraKeys.length > 0) {
    configs.push({
      id: "iteracompute",
      label: "IteraCompute",
      kind: "openai-compatible",
      keys: iteraKeys,
      baseUrl: providerBaseUrl("ITERACOMPUTE_BASE_URL", "https://api.iteracompute.com/v1"),
      configuredModels: iteraModel ? [iteraModel] : [],
      fallbackModels: iteraModel ? [iteraModel] : [],
      explicitlyConfigured: true,
    });
  }

  const freeKeys = splitEnvKeys("FREELLMAPI_API_KEY", "FREELLMAPI_API_KEYS");
  if (freeKeys.length > 0) {
    configs.push({
      id: "freellmapi",
      label: "FreeLLMAPI",
      kind: "openai-compatible",
      keys: freeKeys,
      baseUrl: providerBaseUrl("FREELLMAPI_BASE_URL", "http://127.0.0.1:31415/v1"),
      configuredModels: [],
      fallbackModels: [],
      explicitlyConfigured: true,
    });
  }

  const omniKeys = splitEnvKeys("OMNIROUTE_API_KEY", "OMNIROUTE_API_KEYS");
  if (omniKeys.length > 0) {
    configs.push({
      id: "omniroute",
      label: "OmniRoute",
      kind: "openai-compatible",
      keys: omniKeys,
      baseUrl: providerBaseUrl("OMNIROUTE_BASE_URL", "http://127.0.0.1:20128/v1"),
      configuredModels: [],
      fallbackModels: [],
      explicitlyConfigured: true,
    });
  }

  return configs;
}

const modelCache = new Map<string, { expiresAt: number; result: AvailableModelsResult }>();

function buildConfigFingerprint(configs: ProviderRuntimeConfig[]): string {
  const hash = crypto.createHash("sha256");
  for (const c of configs) {
    hash.update(`${c.id}:${c.baseUrl}:${c.keys.join(",")}:${c.configuredModels.join(",")}|`);
  }
  return hash.digest("hex");
}

async function extractUpstreamError(response: Response): Promise<string> {
  try {
    const raw = await response.text();
    if (!raw.trim()) return "";
    const parsed = JSON.parse(raw) as {
      error?: { message?: string } | string;
      detail?: string;
      message?: string;
    };
    if (typeof parsed.error === "object" && parsed.error?.message) return parsed.error.message.trim();
    if (typeof parsed.error === "string" && parsed.error.trim()) return parsed.error.trim();
    if (typeof parsed.detail === "string" && parsed.detail.trim()) return parsed.detail.trim();
    if (typeof parsed.message === "string" && parsed.message.trim()) return parsed.message.trim();
  } catch {
    // Ignore unparseable bodies
  }
  return "";
}

function toProviderError(providerLabel: string, status: number, detail: string): LlmProviderError {
  if (status === 401 || status === 403) {
    return new LlmProviderError(
      "provider_auth_error",
      `${providerLabel} rejected the configured API key (${status}). Check your API key and base URL.`,
      401,
    );
  }
  if (status === 429) {
    return new LlmProviderError(
      "provider_rate_limited",
      `${providerLabel} rate limit reached (429). Wait a moment and retry.`,
      429,
    );
  }
  if (status === 400 || status === 404 || status === 422) {
    return new LlmProviderError(
      "provider_model_error",
      `${providerLabel} rejected the model or request (${status})${detail ? `: ${detail.slice(0, 180)}` : ". Choose a listed model and retry."}`,
      400,
    );
  }
  return new LlmProviderError(
    "provider_unavailable",
    `${providerLabel} returned HTTP ${status}${detail ? `: ${detail.slice(0, 180)}` : ". Retry shortly."}`,
    502,
  );
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGeminiNativeModels(baseUrl: string, apiKey: string, label: string): Promise<string[]> {
  const models: string[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 3; page += 1) {
    const url = new URL(`${baseUrl.replace(/\/+$/, "")}/models`);
    url.searchParams.set("key", apiKey);
    url.searchParams.set("pageSize", "100");
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const response = await fetchWithTimeout(url.toString(), { method: "GET" }, 6000);
    if (!response.ok) {
      throw toProviderError(label, response.status, await extractUpstreamError(response));
    }
    const data = (await response.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      nextPageToken?: string;
    };
    for (const item of data.models ?? []) {
      const name = typeof item.name === "string" ? item.name.trim() : "";
      if (!name) continue;
      const methods = item.supportedGenerationMethods ?? [];
      if (methods.length > 0 && !methods.includes("generateContent")) continue;
      models.push(name.replace(/^models\//, ""));
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return [...new Set(models)];
}

async function fetchOpenAiModels(
  providerId: ProviderId,
  baseUrl: string,
  apiKey: string,
  label: string,
): Promise<string[]> {
  const endpoint = `${baseUrl.replace(/\/+$/, "")}/models`;
  const response = await fetchWithTimeout(
    endpoint,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
    },
    8000,
  );
  if (!response.ok) {
    throw toProviderError(label, response.status, await extractUpstreamError(response));
  }
  const payload = (await response.json()) as {
    data?: Array<{ id?: string; name?: string; supported_endpoints?: string[] }>;
    models?: Array<{ id?: string; name?: string; supported_endpoints?: string[] }>;
  };
  const entries = Array.isArray(payload.data)
    ? payload.data
    : Array.isArray(payload.models)
      ? payload.models
      : null;
  if (!entries) {
    throw new LlmProviderError("provider_error", `${label} returned an unexpected /models response.`, 502);
  }
  const ids = entries
    .map((item) => {
      const rawId = typeof item.id === "string" ? item.id : typeof item.name === "string" ? item.name : "";
      const cleanId = rawId.trim().replace(/^models\//, "");
      if (!cleanId) return "";
      return isLikelyChatModel(providerId, cleanId, item.supported_endpoints) ? cleanId : "";
    })
    .filter(Boolean);
  return [...new Set(ids)];
}

async function listModelsForProvider(config: ProviderRuntimeConfig): Promise<{ ids: string[]; warning?: string }> {
  let lastError: string | undefined;

  for (const apiKey of config.keys) {
    try {
      const fetched =
        config.kind === "gemini-native"
          ? await fetchGeminiNativeModels(config.baseUrl, apiKey, config.label)
          : await fetchOpenAiModels(config.id, config.baseUrl, apiKey, config.label);
      if (fetched.length > 0) {
        // Put verified configured models first only if they exist in the live catalog
        const liveConfigured = config.configuredModels.filter((m) => fetched.includes(m));
        const preferred =
          config.id === "nvidia"
            ? PREFERRED_NVIDIA_CHAT_MODELS.filter((m) => fetched.includes(m))
            : [];
        const merged = [...new Set([...liveConfigured, ...preferred, ...fetched])];
        return { ids: merged };
      }
    } catch (reason) {
      if (reason instanceof LlmProviderError) {
        lastError = reason.message;
      } else if (reason instanceof Error && reason.name === "AbortError") {
        lastError = `${config.label} timed out while loading models from ${config.baseUrl}.`;
      } else {
        lastError = `${config.label} could not be reached at ${config.baseUrl}.`;
      }
    }
  }

  const fallback = [...new Set([...config.configuredModels, ...config.fallbackModels])];
  return {
    ids: fallback,
    warning: lastError ?? (fallback.length === 0 ? `${config.label} returned no models.` : undefined),
  };
}

export async function listAvailableModels(forceRefresh = false): Promise<AvailableModelsResult> {
  const configs = getProviderConfigs();
  const configuredProviders = configs.map((c) => c.id);
  if (configs.length === 0) {
    return { models: ["workspace-assistant"], warnings: [], configuredProviders: [] };
  }

  const fingerprint = buildConfigFingerprint(configs);
  const now = Date.now();
  if (!forceRefresh) {
    const cached = modelCache.get(fingerprint);
    if (cached && cached.expiresAt > now) {
      return cached.result;
    }
  }

  const settled = await Promise.all(configs.map((config) => listModelsForProvider(config).then((res) => ({ config, ...res }))));
  const verifiedModels: string[] = [];
  const explicitUnverifiedModels: string[] = [];
  const implicitUnverifiedModels: string[] = [];
  const warnings: string[] = [];

  for (const item of settled) {
    if (item.warning) warnings.push(item.warning);
    const target = !item.warning
      ? verifiedModels
      : item.config.explicitlyConfigured
        ? explicitUnverifiedModels
        : implicitUnverifiedModels;
    for (const id of item.ids) {
      target.push(`${item.config.id}::${id}`);
    }
  }

  const hasActiveExternal = verifiedModels.length > 0 || explicitUnverifiedModels.length > 0;
  const models = hasActiveExternal
    ? [...verifiedModels, ...explicitUnverifiedModels, ...implicitUnverifiedModels, "workspace-assistant"]
    : ["workspace-assistant", ...implicitUnverifiedModels];

  const result: AvailableModelsResult = {
    models: [...new Set(models)],
    warnings,
    configuredProviders,
  };
  modelCache.set(fingerprint, { expiresAt: now + 30_000, result });
  return result;
}

export function getAvailableModels(): string[] {
  const configs = getProviderConfigs();
  const models: string[] = [];
  for (const config of configs) {
    const seed = config.configuredModels.length > 0 ? config.configuredModels : config.fallbackModels;
    for (const id of seed) {
      models.push(`${config.id}::${id}`);
    }
  }
  models.push("workspace-assistant");
  return [...new Set(models)];
}

export async function getDefaultModelId(): Promise<string> {
  const { models } = await listAvailableModels();
  return models[0] || "workspace-assistant";
}

async function callGeminiNative(
  baseUrl: string,
  apiKey: string,
  label: string,
  model: string,
  systemPrompt: string,
  history: LlmMessage[],
  maxOutputTokens: number,
): Promise<string> {
  const targetModel = model.replace(/^models\//, "");
  const endpoint = `${baseUrl.replace(/\/+$/, "")}/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = history.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  let response: Response;
  try {
    response = await fetchWithTimeout(
      endpoint,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { maxOutputTokens },
        }),
      },
      45_000,
    );
  } catch (reason) {
    if (reason instanceof Error && reason.name === "AbortError") {
      throw new LlmProviderError("provider_timeout", `${label} timed out while generating a response.`, 504);
    }
    throw new LlmProviderError("provider_unavailable", `${label} could not be reached at ${baseUrl}.`, 502);
  }

  if (!response.ok) {
    throw toProviderError(label, response.status, await extractUpstreamError(response));
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();
  if (!text) {
    throw new LlmProviderError("provider_empty", `${label} returned an empty response for model "${targetModel}".`, 502);
  }
  return text;
}

async function callOpenAiCompatible(
  baseUrl: string,
  apiKey: string,
  label: string,
  model: string,
  systemPrompt: string,
  history: LlmMessage[],
  maxOutputTokens: number,
): Promise<string> {
  let response: Response;
  try {
    response = await fetchWithTimeout(
      `${baseUrl.replace(/\/+$/, "")}/chat/completions`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            ...history.map((msg) => ({ role: msg.role, content: msg.content })),
          ],
          max_tokens: maxOutputTokens,
        }),
      },
      45_000,
    );
  } catch (reason) {
    if (reason instanceof Error && reason.name === "AbortError") {
      throw new LlmProviderError("provider_timeout", `${label} timed out while generating a response.`, 504);
    }
    throw new LlmProviderError("provider_unavailable", `${label} could not be reached at ${baseUrl}.`, 502);
  }

  if (!response.ok) {
    throw toProviderError(label, response.status, await extractUpstreamError(response));
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string | Array<{ text?: string }> } }[];
  };
  const rawContent = data.choices?.[0]?.message?.content;
  const text =
    typeof rawContent === "string"
      ? rawContent.trim()
      : Array.isArray(rawContent)
        ? rawContent.map((part) => part.text ?? "").join("").trim()
        : "";
  if (!text) {
    throw new LlmProviderError("provider_empty", `${label} returned an empty response for model "${model}".`, 502);
  }
  return text;
}

async function invokeProvider(
  config: ProviderRuntimeConfig,
  model: string,
  systemPrompt: string,
  history: LlmMessage[],
  maxOutputTokens: number,
): Promise<string> {
  let lastError: LlmProviderError | null = null;
  for (let i = 0; i < config.keys.length; i += 1) {
    const apiKey = config.keys[i];
    try {
      if (config.kind === "gemini-native") {
        return await callGeminiNative(config.baseUrl, apiKey, config.label, model, systemPrompt, history, maxOutputTokens);
      }
      return await callOpenAiCompatible(config.baseUrl, apiKey, config.label, model, systemPrompt, history, maxOutputTokens);
    } catch (reason) {
      const err =
        reason instanceof LlmProviderError
          ? reason
          : new LlmProviderError("provider_unavailable", `${config.label} request failed.`, 502);
      const retryable = err.code === "provider_auth_error" || err.code === "provider_rate_limited" || err.code === "provider_model_error";
      if (!retryable || i === config.keys.length - 1) {
        throw err;
      }
      lastError = err;
    }
  }
  throw lastError ?? new LlmProviderError("provider_not_configured", `No API keys configured for ${config.label}.`, 400);
}

function resolveTarget(
  requestedModel: string,
  configs: ProviderRuntimeConfig[],
): { config: ProviderRuntimeConfig; model: string } | null {
  if (configs.length === 0) return null;

  if (requestedModel.includes("::")) {
    const [rawProvider, rawModel] = requestedModel.split("::", 2);
    const providerId = rawProvider.trim().toLowerCase();
    const model = rawModel.trim();
    const exact = configs.find((c) => c.id === providerId);
    if (exact) return { config: exact, model };
    if (providerId === "google") {
      const gemini = configs.find((c) => c.id === "gemini");
      if (gemini) return { config: gemini, model };
    }
    if (providerId === "gemini") {
      const google = configs.find((c) => c.id === "google");
      if (google) return { config: google, model };
    }
    throw new LlmProviderError(
      "provider_not_configured",
      `Provider "${providerId}" is not configured. Check your API key in .env or pick another model.`,
      400,
    );
  }

  const normalized = requestedModel.replace(/^models\//, "");
  if (/^(gemini|gemma)-/i.test(normalized)) {
    const geminiOrGoogle = configs.find((c) => c.id === "gemini") ?? configs.find((c) => c.id === "google");
    if (geminiOrGoogle) return { config: geminiOrGoogle, model: normalized };
  }
  if (/^(gpt-|o1|o3|o4|chatgpt-)/i.test(normalized)) {
    const openai = configs.find((c) => c.id === "openai");
    if (openai) return { config: openai, model: normalized };
  }
  const byConfiguredModel = configs.find((c) => c.configuredModels.includes(requestedModel));
  if (byConfiguredModel) {
    return { config: byConfiguredModel, model: requestedModel };
  }
  return { config: configs[0], model: requestedModel };
}

export async function generateAssistantText(options: {
  modelId: string | null;
  systemPrompt: string;
  history: LlmMessage[];
  sources?: Source[];
  memories?: string[];
  responseStyle?: "clear" | "concise" | "detailed";
}): Promise<string> {
  const configs = getProviderConfigs();
  const maxOutputTokens = getMaxOutputTokens();

  let requestedModel = options.modelId?.trim() || "";
  if (!requestedModel) {
    if (configs.length > 0) {
      const { models } = await listAvailableModels();
      requestedModel = models[0] || "workspace-assistant";
    } else {
      requestedModel = "workspace-assistant";
    }
  }

  if (requestedModel !== "workspace-assistant" && configs.length > 0) {
    const target = resolveTarget(requestedModel, configs);
    if (target) {
      return invokeProvider(target.config, target.model, options.systemPrompt, options.history, maxOutputTokens);
    }
  } else if (requestedModel !== "workspace-assistant" && configs.length === 0) {
    throw new LlmProviderError(
      "provider_not_configured",
      `No provider API key is configured for model "${requestedModel}". Add your key to .env or switch to "workspace-assistant".`,
      400,
    );
  }

  const latestPrompt = options.history.at(-1)?.content.trim() || "";
  const lines: string[] = [];

  if (options.sources?.length) {
    lines.push("Based on the documents in your workspace:");
    for (const source of options.sources.slice(0, 3)) {
      const snippet = source.excerpt.replace(/\s+/g, " ").trim().slice(0, 220);
      lines.push(`- **${source.filename}**: ${snippet || "Attached for context."}`);
    }
    lines.push("");
  }

  if (options.memories?.length && options.responseStyle !== "concise") {
    lines.push(`Using your saved context (${options.memories.length} ${options.memories.length === 1 ? "memory" : "memories"} active).`);
    lines.push("");
  }

  if (latestPrompt.toLowerCase().includes("analyze") && options.sources?.length) {
    lines.push(
      `### Document Summary\n- Reviewed **${options.sources.length}** document excerpt(s).\n- Key context extracted and indexed for follow-up questions.\n\nAsk a specific question about any section above to dig deeper.`,
    );
  } else if (options.responseStyle === "concise") {
    lines.push(`Here is a concise response to your request: "${latestPrompt.slice(0, 180)}". Configure a provider key (\`NVIDIA_API_KEY\`, \`GEMINI_API_KEY\`, \`GOOGLE_API_KEY\`, or \`OPENAI_API_KEY\`) in \`.env\` at the project root for live model completions.`);
  } else {
    lines.push(
      `I received your request:\n\n> ${latestPrompt.slice(0, 280)}\n\nThe workspace is running in local preview mode because no active external provider key (\`NVIDIA_API_KEY\`, \`GEMINI_API_KEY\`, \`GOOGLE_API_KEY\`, or \`OPENAI_API_KEY\`) was found in the server environment or project \`.env\` file.`,
    );
  }

  return lines.join("\n").trim();
}

export async function generateStructuredArtifact(
  kind: "document" | "spreadsheet",
  prompt: string,
  modelId: string | null,
): Promise<Record<string, unknown>> {
  const instructions =
    kind === "document"
      ? 'Return valid JSON only (no markdown fences) with keys: kind="document", title, subtitle, introduction, sections (array of {heading, paragraphs}), tables (array of {heading, columns, rows}), conclusion.'
      : 'Return valid JSON only (no markdown fences) with keys: kind="spreadsheet", title, description, sheets (array of {name, description, columns, rows}), notes (array of strings).';

  const configs = getProviderConfigs();
  if (configs.length > 0 && modelId !== "workspace-assistant") {
    try {
      const reply = await generateAssistantText({
        modelId,
        systemPrompt: instructions,
        history: [{ role: "user", content: prompt }],
      });
      const cleaned = reply.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const parsed = JSON.parse(cleaned) as Record<string, unknown>;
      if (parsed && parsed.kind === kind) return parsed;
    } catch {
      // Fall through to structured template if upstream model returns invalid JSON or fails.
    }
  }

  const titleTopic = prompt.split(/[.!?\n]/)[0]?.trim().slice(0, 72) || "Workspace Brief";

  if (kind === "spreadsheet") {
    return {
      kind: "spreadsheet",
      title: titleTopic,
      description: `Structured workbook generated from: ${prompt.slice(0, 180)}`,
      sheets: [
        {
          name: "Summary",
          description: "Primary tracking table",
          columns: ["Category", "Item", "Planned", "Actual", "Variance"],
          rows: [
            ["Core", "Primary Allocation", 1200, 1150, 50],
            ["Operations", "Monthly Services", 450, 475, -25],
            ["Contingency", "Reserve Buffer", 300, 200, 100],
          ],
        },
        {
          name: "Action Items",
          description: "Follow-up milestones",
          columns: ["Milestone", "Owner", "Target Date", "Status"],
          rows: [
            ["Initial Review", "Workspace Owner", "2026-12-30", "Planned"],
            ["Monthly Audit", "Workspace Owner", "2027-01-15", "Pending"],
          ],
        },
      ],
      notes: [
        "Generated from your prompt instructions.",
        "Adjust numeric values directly in Excel or Google Sheets after download.",
      ],
    };
  }

  return {
    kind: "document",
    title: titleTopic,
    subtitle: "Prepared in Personal AI Workspace",
    introduction: `This document outlines a structured plan based on your request: "${prompt.slice(0, 240)}".`,
    sections: [
      {
        heading: "Executive Summary",
        paragraphs: [
          "This structured draft organizes key objectives, deliverables, and next steps into a ready-to-export format.",
        ],
      },
      {
        heading: "Key Recommendations",
        paragraphs: [
          "Prioritize measurable milestones, assign clear ownership, and review progress against baseline targets at regular checkpoints.",
        ],
      },
    ],
    tables: [
      {
        heading: "Execution Plan",
        columns: ["Phase", "Deliverable", "Timeline", "Owner"],
        rows: [
          ["Phase 1", "Scope & Requirements", "Week 1", "Lead"],
          ["Phase 2", "Implementation & Review", "Week 2–3", "Team"],
          ["Phase 3", "Final Sign-off", "Week 4", "Stakeholders"],
        ],
      },
    ],
    conclusion: "Review and customize the sections above before exporting to Word or PDF.",
  };
}
