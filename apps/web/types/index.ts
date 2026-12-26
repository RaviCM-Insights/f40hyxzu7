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

export type AcademySection =
  | "dashboard"
  | "roadmap"
  | "books"
  | "candlesticks"
  | "math"
  | "tutor"
  | "lab"
  | "journal"
  | "analytics"
  | "settings";

export type AcademyQuizAttempt = {
  id: string;
  scope: "roadmap" | "book" | "candlestick" | "lab";
  targetId: string;
  title: string;
  score: number;
  total: number;
  weakAreas: string[];
  completedAt: string;
};

export type AcademyActivity = {
  id: string;
  kind: "topic" | "quiz" | "book" | "candlestick" | "lab" | "journal" | "tutor" | "math";
  title: string;
  detail: string;
  timestamp: string;
};

export type DemoJournalEntry = {
  id: string;
  pair: string;
  direction: "long" | "short";
  timeframe: string;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskPercent: number;
  plannedRR: number;
  realizedR: number;
  outcome: "win" | "loss" | "breakeven";
  setup: string;
  entryReason: string;
  exitReason: string;
  emotionalNote: string;
  emotionTag: "calm" | "fomo" | "fearful" | "impatient" | "disciplined";
  lessonLearned: string;
  createdAt: string;
};

export type AcademyPreferences = {
  accountCurrency: string;
  defaultRiskPercent: number;
  dailyGoalMinutes: number;
  experienceLevel: "beginner" | "intermediate" | "advanced";
};

export type ScoreSummary = {
  bestScore: number;
  total: number;
  lastAttemptAt: string;
};

export type AcademyState = {
  completedTopics: string[];
  completedChapters: string[];
  masteredCandlesticks: string[];
  topicQuizScores: Record<string, ScoreSummary>;
  chapterQuizScores: Record<string, ScoreSummary>;
  labAttempts: AcademyQuizAttempt[];
  quizHistory: AcademyQuizAttempt[];
  journalEntries: DemoJournalEntry[];
  studyDates: string[];
  recentActivity: AcademyActivity[];
  revisionQueue: string[];
  preferences: AcademyPreferences;
  updatedAt: string;
};


