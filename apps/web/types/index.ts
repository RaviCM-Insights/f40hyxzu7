export type User = { id: string; email: string; created_at: string };
export type AuthResponse = { user: User; csrf_token: string };
export type Conversation = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};
export type Source = { document_id: string; filename: string; excerpt: string; score?: number };
export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: Source[];
  created_at: string;
};
export type Memory = {
  id: string;
  content: string;
  source: string | null;
  created_at: string;
  updated_at: string;
};
export type DocumentFile = { id: string; filename: string; created_at: string };
export type AssistantSettings = {
  model_id: string | null;
  response_style: "clear" | "concise" | "detailed";
  timezone: string;
  enabled_tools: string[];
};
export type ToolInfo = { name: string; description: string; input_schema: Record<string, unknown> };
export type SpeechVoice = { id: string; language: string; label: string };
export type SpeechVoiceOptions = { languages: string[]; voices: SpeechVoice[] };

