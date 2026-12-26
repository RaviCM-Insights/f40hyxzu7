"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";

import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import type { AcademyPreferences, AcademyState, AssistantSettings, ToolInfo, User } from "@/types";

const toolLabels: Record<string, { label: string; fields: string[] }> = {
  calculator: { label: "Calculator", fields: ["expression"] },
  current_time: { label: "Date and time", fields: ["timezone"] },
  document_search: { label: "Document search", fields: ["query"] },
};

type WorkspaceToolTarget = "chat" | "documents" | "memories" | "voice" | "calls";

type SettingsPanelProps = {
  user: User;
  academyState: AcademyState | null;
  onSaveAcademyPreferences: (prefs: Partial<AcademyPreferences>) => Promise<void>;
  onResetAcademyProgress: () => Promise<void>;
  onOpenWorkspaceTool: (target: WorkspaceToolTarget) => void;
  onSignOut: () => void;
  onAccountDeleted: () => void;
  onOpenImageGeneration: () => void;
};

export function SettingsPanel({
  user,
  academyState,
  onSaveAcademyPreferences,
  onResetAcademyProgress,
  onOpenWorkspaceTool,
  onSignOut,
  onAccountDeleted,
  onOpenImageGeneration,
}: SettingsPanelProps) {
  const [settings, setSettings] = useState<AssistantSettings>({ model_id: null, response_style: "clear", timezone: "Asia/Kolkata", enabled_tools: [] });
  const [acadPrefs, setAcadPrefs] = useState<AcademyPreferences>(
    academyState?.preferences ?? {
      accountCurrency: "USD",
      defaultRiskPercent: 1,
      dailyGoalMinutes: 30,
      experienceLevel: "beginner",
    },
  );
  const [acadBusy, setAcadBusy] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [configuredProviders, setConfiguredProviders] = useState<string[]>([]);
  const [refreshingModels, setRefreshingModels] = useState(false);
  const [tools, setTools] = useState<ToolInfo[]>([]);
  const [modelMessage, setModelMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toolBusy, setToolBusy] = useState(false);
  const [toolName, setToolName] = useState("calculator");
  const [toolValue, setToolValue] = useState("");
  const [toolResult, setToolResult] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function loadModels(forceRefresh = false) {
    if (forceRefresh) setRefreshingModels(true);
    try {
      const available = await api.models(forceRefresh);
      setModels(available.models);
      setConfiguredProviders(available.configuredProviders ?? []);
      setModelMessage(available.warnings?.length ? available.warnings.join(" ") : "");
    } catch (reason) {
      setModelMessage(reason instanceof Error ? reason.message : "Could not load available models.");
    } finally {
      if (forceRefresh) setRefreshingModels(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api.settings().then((current) => {
      if (cancelled) return;
      setSettings(current);
      setSettingsLoaded(true);
    }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load settings.");
    });
    api.models().then((available) => {
      if (cancelled) return;
      setModels(available.models);
      setConfiguredProviders(available.configuredProviders ?? []);
      setModelMessage(available.warnings?.length ? available.warnings.join(" ") : "");
    }).catch((reason: unknown) => {
      if (!cancelled) setModelMessage(reason instanceof Error ? reason.message : "Could not load available models.");
    });
    api.tools().then((listedTools) => {
      if (cancelled) return;
      setTools(listedTools.tools);
      setToolName(listedTools.tools[0]?.name || "calculator");
    }).catch((reason: unknown) => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load available tools.");
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (academyState?.preferences) {
      setAcadPrefs(academyState.preferences);
    }
  }, [academyState?.preferences]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!settingsLoaded) return;
    setBusy(true);
    setError("");
    setNotice("");
    try { setSettings(await api.saveSettings(settings)); setNotice("Your settings have been saved."); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save settings."); }
    finally { setBusy(false); }
  }

  async function saveAcademyPrefs(event: FormEvent) {
    event.preventDefault();
    setAcadBusy(true);
    setError("");
    setNotice("");
    try {
      await onSaveAcademyPreferences(acadPrefs);
      setNotice("Academy study preferences updated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save Academy preferences.");
    } finally {
      setAcadBusy(false);
    }
  }

  async function confirmResetProgress() {
    setAcadBusy(true);
    setError("");
    setNotice("");
    try {
      await onResetAcademyProgress();
      setConfirmResetOpen(false);
      setNotice("Academy progress, quizzes, and demo journal entries have been reset.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reset Academy progress.");
    } finally {
      setAcadBusy(false);
    }
  }

  async function runTool(event: FormEvent) {
    event.preventDefault();
    setError("");
    setToolResult("");
    const key = toolName === "calculator" ? "expression" : toolName === "current_time" ? "timezone" : "query";
    const value = toolName === "current_time" && !toolValue.trim() ? settings.timezone : toolValue.trim();
    setToolBusy(true);
    try { setToolResult(JSON.stringify(await api.runTool(toolName, { [key]: value }), null, 2)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Tool could not run."); }
    finally { setToolBusy(false); }
  }

  async function exportAccount() {
    setError("");
    try {
      const data = await api.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "personal-ai-data-export.json";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not export your data."); }
  }

  async function deleteAccount() {
    if (deleteConfirmation !== "DELETE" || !deletePassword) return;
    setDeletingAccount(true);
    setError("");
    try { await api.deleteAccount(deletePassword); onAccountDeleted(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete this account."); }
    finally { setDeletingAccount(false); setDeletePassword(""); }
  }

  function closeDeleteConfirmation() {
    setDeleteOpen(false);
    setDeletePassword("");
    setDeleteConfirmation("");
  }

  const selectedTool = tools.find((tool) => tool.name === toolName);
  const inputLabel = toolName === "calculator" ? "Arithmetic expression" : toolName === "current_time" ? "Time zone" : "Search query";
  const inputPlaceholder = toolName === "calculator" ? "(24 * 7) + 3" : toolName === "current_time" ? "Asia/Kolkata" : "project goals";

  return (
    <section className="content-page settings-page">
      <div className="page-heading"><div><h1>Settings & tools</h1><p className="page-description">Choose how your assistant responds, control its tools, and manage your data.</p></div><div className="heading-orb settings-orb"><Icon name="sliders" size={27} /></div></div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}
      <div className="settings-layout">
        <form className="panel settings-panel" onSubmit={(event) => void saveAcademyPrefs(event)}>
          <div className="panel-heading"><div className="panel-icon lavender"><Icon name="graduation" /></div><div><h2>Academy preferences</h2><p>Personalize risk defaults and daily study targets</p></div></div>
          <label htmlFor="acad-currency">Account Currency</label>
          <select id="acad-currency" value={acadPrefs.accountCurrency} onChange={(e) => setAcadPrefs((p) => ({ ...p, accountCurrency: e.target.value }))}>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="JPY">JPY (¥)</option>
            <option value="INR">INR (₹)</option>
          </select>
          <label htmlFor="acad-risk">Default Risk per Demo Trade (%)</label>
          <input id="acad-risk" type="number" step="0.1" min="0.1" max="10" value={acadPrefs.defaultRiskPercent} onChange={(e) => setAcadPrefs((p) => ({ ...p, defaultRiskPercent: Number(e.target.value) || 1 }))} />
          <label htmlFor="acad-goal">Daily Study Goal (Minutes)</label>
          <input id="acad-goal" type="number" min="5" max="360" value={acadPrefs.dailyGoalMinutes} onChange={(e) => setAcadPrefs((p) => ({ ...p, dailyGoalMinutes: Number(e.target.value) || 30 }))} />
          <label htmlFor="acad-level">Self-Assessed Level</label>
          <select id="acad-level" value={acadPrefs.experienceLevel} onChange={(e) => setAcadPrefs((p) => ({ ...p, experienceLevel: e.target.value as AcademyPreferences["experienceLevel"] }))}>
            <option value="beginner">Beginner (Fundamentals &amp; Candlesticks)</option>
            <option value="intermediate">Intermediate (Structure, Patterns &amp; Risk)</option>
            <option value="advanced">Advanced (Expectancy &amp; Independent Thesis)</option>
          </select>
          <div className="academy-inline-actions mt-4">
            <button type="submit" className="button button-primary" disabled={acadBusy}>{acadBusy ? "Saving…" : "Save Academy Preferences"}</button>
            {!confirmResetOpen ? (
              <button type="button" className="button button-secondary" onClick={() => setConfirmResetOpen(true)}>Reset Study Progress</button>
            ) : (
              <>
                <button type="button" className="button button-danger" disabled={acadBusy} onClick={() => void confirmResetProgress()}>Confirm Reset</button>
                <button type="button" className="button button-secondary" onClick={() => setConfirmResetOpen(false)}>Cancel</button>
              </>
            )}
          </div>
        </form>

        <section className="panel">
          <div className="panel-heading"><div className="panel-icon blue"><Icon name="library" /></div><div><h2>Personal AI Workspace &amp; Study Files</h2><p>Manage study documents, memories, conversations, and voice tools fed into your AI Trading Tutor</p></div></div>
          <button type="button" className="account-action" onClick={() => onOpenWorkspaceTool("documents")}>
            <span><Icon name="library" /></span>
            <span><b>Knowledge Base Documents</b><small>Upload PDFs, books, notes, or chart screenshots for AI Tutor retrieval</small></span>
            <Icon name="chevronRight" size={15} />
          </button>
          <button type="button" className="account-action" onClick={() => onOpenWorkspaceTool("memories")}>
            <span><Icon name="bookmark" /></span>
            <span><b>Saved Learning Memories</b><small>Store personal trading rules and risk reminders used in every tutor session</small></span>
            <Icon name="chevronRight" size={15} />
          </button>
          <button type="button" className="account-action" onClick={() => onOpenWorkspaceTool("chat")}>
            <span><Icon name="chat" /></span>
            <span><b>General AI Conversations</b><small>Open multi-turn AI workspace chats with file attachments and Word/PDF exports</small></span>
            <Icon name="chevronRight" size={15} />
          </button>
          <button type="button" className="account-action" onClick={() => onOpenWorkspaceTool("voice")}>
            <span><Icon name="mic" /></span>
            <span><b>Voice Assistant</b><small>Speak questions and review spoken study Q&amp;A</small></span>
            <Icon name="chevronRight" size={15} />
          </button>
          <button type="button" className="account-action" onClick={() => onOpenWorkspaceTool("calls")}>
            <span><Icon name="phone" /></span>
            <span><b>Call Sessions</b><small>Live structured study/mock interview sessions</small></span>
            <Icon name="chevronRight" size={15} />
          </button>
        </section>
      </div>

      <div className="settings-layout mt-4">
        <form className="panel settings-panel" onSubmit={save}>
          <div className="panel-heading"><div className="panel-icon blue"><Icon name="sliders" /></div><div><h2>Assistant preferences</h2><p>Applied to new responses</p></div></div>
          <div className="academy-inline-actions">
            <label htmlFor="model-choice">AI model</label>
            <button type="button" className="text-button" disabled={refreshingModels} onClick={() => void loadModels(true)}>
              {refreshingModels ? "Refreshing…" : "Refresh models"}
            </button>
          </div>
          {models.length > 0 ? <select id="model-choice" value={settings.model_id || ""} onChange={(event) => setSettings((value) => ({ ...value, model_id: event.target.value || null }))}><option value="">Use the server default ({models[0]})</option>{models.map((model) => <option key={model} value={model}>{model}</option>)}</select> : <div className="notice notice-neutral" role="note">{modelMessage || "No models are available."} Set a provider key in the root .env file.</div>}
          {models.length > 0 && modelMessage && <div className="notice notice-error" role="alert">{modelMessage}</div>}
          <label htmlFor="response-style">Response style</label>
          <select id="response-style" value={settings.response_style} onChange={(event) => setSettings((value) => ({ ...value, response_style: event.target.value as AssistantSettings["response_style"] }))}><option value="clear">Clear and balanced</option><option value="concise">Concise</option><option value="detailed">Detailed</option></select>
          <label htmlFor="timezone">Time zone for date and time tool</label>
          <input id="timezone" value={settings.timezone} onChange={(event) => setSettings((value) => ({ ...value, timezone: event.target.value }))} placeholder="Asia/Kolkata" />
          <div className="tool-permissions"><strong>Available tools</strong><p>These tools run only when you call them.</p>{Object.entries(toolLabels).map(([id, item]) => <label className="toggle-row" key={id}><span><b>{item.label}</b><small>{id === "calculator" ? "Safe arithmetic" : id === "current_time" ? "Read-only time lookup" : "Search your uploaded files"}</small></span><input type="checkbox" checked={settings.enabled_tools.includes(id)} onChange={(event) => setSettings((value) => ({ ...value, enabled_tools: event.target.checked ? [...value.enabled_tools, id] : value.enabled_tools.filter((name) => name !== id) }))} /></label>)}</div>
          <p className="field-hint">
            Detected providers: {configuredProviders.length ? configuredProviders.join(", ") : "none (add NVIDIA_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY to .env at the project root)"}.
          </p>
          <button type="submit" className="button button-primary" disabled={busy || !settingsLoaded}>{busy ? "Saving…" : "Save preferences"}</button>
        </form>

        <div className="settings-side-column">
          <section className="panel tool-runner">
            <div className="panel-heading"><div className="panel-icon lavender"><Icon name="terminal" /></div><div><h2>Run a safe tool</h2><p>Inputs are validated and execution is audited.</p></div></div>
            <form onSubmit={runTool}>
              <label htmlFor="tool-select">Tool</label>
              <select id="tool-select" value={toolName} onChange={(event) => { setToolName(event.target.value); setToolValue(""); setToolResult(""); }}>
                {tools.map((tool) => <option value={tool.name} key={tool.name}>{toolLabels[tool.name]?.label || tool.name}</option>)}
              </select>
              {selectedTool && <p className="tool-description">{selectedTool.description}</p>}
              <label htmlFor="tool-input">{inputLabel}</label>
              <input id="tool-input" value={toolValue} onChange={(event) => setToolValue(event.target.value)} placeholder={inputPlaceholder} required={toolName !== "current_time"} />
              <button type="submit" className="button button-dark" disabled={!selectedTool || toolBusy}>{toolBusy ? "Running…" : "Run tool"} <Icon name="arrowRight" size={15} /></button>
            </form>
            {toolResult && <pre className="tool-output" aria-live="polite">{toolResult}</pre>}
            <button type="button" className="text-button compact-image-tool" aria-haspopup="dialog" onClick={onOpenImageGeneration}><Icon name="wand" size={16} />Image Generation</button>
          </section>

          <section className="panel account-panel">
            <div className="panel-heading"><div className="panel-icon peach"><Icon name="user" /></div><div><h2>Your account</h2><p>{user.email}</p></div></div>
            <button type="button" className="account-action" onClick={() => void exportAccount()}><span><Icon name="download" /></span><span><b>Export your data</b><small>Download conversations, memories, and documents as JSON</small></span><Icon name="chevronRight" size={15} /></button>
            <button type="button" className="account-action" onClick={onSignOut}><span><Icon name="logout" /></span><span><b>Log out</b><small>End your session on this browser and invalidate active sessions</small></span><Icon name="chevronRight" size={15} /></button>
            <button type="button" className="account-action danger-action" onClick={() => { setError(""); setDeleteOpen(true); }}><span><Icon name="trash" /></span><span><b>Delete account</b><small>Permanently remove your private data</small></span><Icon name="chevronRight" size={15} /></button>
            {deleteOpen && <fieldset className="delete-confirmation" aria-labelledby="delete-account-heading">
              <legend id="delete-account-heading">Confirm account deletion</legend>
              <p>This permanently deletes your conversations, memories, documents, and account. Enter your password and type <strong>DELETE</strong> to continue.</p>
              <label htmlFor="delete-account-password">Current password</label>
              <input id="delete-account-password" type="password" autoComplete="current-password" minLength={12} maxLength={256} value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
              <label htmlFor="delete-account-confirmation">Type DELETE to confirm</label>
              <input id="delete-account-confirmation" autoComplete="off" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} />
              <div className="delete-confirmation-actions">
                <button type="button" className="button button-secondary" onClick={closeDeleteConfirmation} disabled={deletingAccount}>Cancel</button>
                <button type="button" className="button button-danger" onClick={() => void deleteAccount()} disabled={deletingAccount || deleteConfirmation !== "DELETE" || deletePassword.length < 12}>{deletingAccount ? "Deleting…" : "Permanently delete"}</button>
              </div>
            </fieldset>}
          </section>
        </div>
      </div>
      <div className="privacy-note"><Icon name="shield" /><p><strong>Educational Integrity:</strong> This Personal AI Trading Academy provides educational analysis only and does not offer live signals, broker integration, or automated trading.</p></div>
    </section>
  );
}

