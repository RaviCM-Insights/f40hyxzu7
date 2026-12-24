"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";

import { ArrowRightIcon, CloseIcon, DownloadIcon, LogoutIcon, SettingsIcon, ShieldIcon, TerminalIcon } from "@/components/icons";
import { api } from "@/lib/api";
import type { AssistantSettings, ToolInfo, User } from "@/types";

const toolLabels: Record<string, { label: string; fields: string[] }> = {
  calculator: { label: "Calculator", fields: ["expression"] },
  current_time: { label: "Date and time", fields: ["timezone"] },
  document_search: { label: "Document search", fields: ["query"] },
};

export function SettingsPanel({ user, onSignOut, onAccountDeleted }: { user: User; onSignOut: () => void; onAccountDeleted: () => void }) {
  const [settings, setSettings] = useState<AssistantSettings>({ model_id: null, response_style: "clear", timezone: "Asia/Kolkata", enabled_tools: [] });
  const [models, setModels] = useState<string[]>([]);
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
      if (!cancelled) setModels(available.models);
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
      <div className="page-heading">
        <div>
          <p className="eyebrow">Workspace configuration</p>
          <h1>Settings &amp; tools</h1>
          <p className="page-description">Choose how your assistant responds, control its tools, and manage your account data.</p>
        </div>
        <div className="heading-orb" aria-hidden="true"><SettingsIcon width={22} height={22} /></div>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}
      <div className="settings-layout">
        <form className="panel settings-panel" onSubmit={save}>
          <div className="panel-heading">
            <div className="panel-icon" aria-hidden="true"><SettingsIcon width={18} height={18} /></div>
            <div><h2>Assistant preferences</h2><p>Applied to new responses</p></div>
          </div>
          <label htmlFor="model-choice">AI model</label>
          {models.length > 0 ? (
            <select id="model-choice" value={settings.model_id || ""} onChange={(event) => setSettings((value) => ({ ...value, model_id: event.target.value || null }))}>
              <option value="">Use the server default</option>
              {models.map((model) => <option key={model} value={model}>{model}</option>)}
            </select>
          ) : (
            <div className="notice notice-neutral" role="note">
              {modelMessage || "No models are available."} Configure an API key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `NVIDIA_API_KEY`) in the server environment to load models.
            </div>
          )}
          <label htmlFor="response-style">Response style</label>
          <select id="response-style" value={settings.response_style} onChange={(event) => setSettings((value) => ({ ...value, response_style: event.target.value as AssistantSettings["response_style"] }))}>
            <option value="clear">Clear and balanced</option>
            <option value="concise">Concise</option>
            <option value="detailed">Detailed</option>
          </select>
          <label htmlFor="timezone">Time zone for date and time tool</label>
          <input id="timezone" value={settings.timezone} onChange={(event) => setSettings((value) => ({ ...value, timezone: event.target.value }))} placeholder="Asia/Kolkata" />
          <div className="tool-permissions">
            <strong>Available tools</strong>
            <p>These tools run only when you invoke them.</p>
            {Object.entries(toolLabels).map(([id, item]) => (
              <label className="toggle-row" key={id}>
                <span>
                  <b>{item.label}</b>
                  <small>{id === "calculator" ? "Safe arithmetic" : id === "current_time" ? "Read-only time lookup" : "Search your uploaded files"}</small>
                </span>
                <input
                  type="checkbox"
                  checked={settings.enabled_tools.includes(id)}
                  onChange={(event) => setSettings((value) => ({
                    ...value,
                    enabled_tools: event.target.checked
                      ? [...value.enabled_tools, id]
                      : value.enabled_tools.filter((name) => name !== id),
                  }))}
                />
              </label>
            ))}
          </div>
          <p className="field-hint">Provider API keys are read strictly on the server and are never exposed to the browser.</p>
          <button type="submit" className="button button-primary" disabled={busy || !settingsLoaded}>{busy ? "Saving…" : "Save preferences"}</button>
        </form>

        <div className="settings-side-column">
          <section className="panel tool-runner">
            <div className="panel-heading">
              <div className="panel-icon" aria-hidden="true"><TerminalIcon width={18} height={18} /></div>
              <div><h2>Run a safe tool</h2><p>Inputs are validated before execution.</p></div>
            </div>
            <form onSubmit={runTool}>
              <label htmlFor="tool-select">Tool</label>
              <select id="tool-select" value={toolName} onChange={(event) => { setToolName(event.target.value); setToolValue(""); setToolResult(""); }}>
                {tools.map((tool) => <option value={tool.name} key={tool.name}>{toolLabels[tool.name]?.label || tool.name}</option>)}
              </select>
              {selectedTool && <p className="tool-description">{selectedTool.description}</p>}
              <label htmlFor="tool-input">{inputLabel}</label>
              <input id="tool-input" value={toolValue} onChange={(event) => setToolValue(event.target.value)} placeholder={inputPlaceholder} required={toolName !== "current_time"} />
              <button type="submit" className="button button-dark" disabled={!selectedTool || toolBusy}>
                {toolBusy ? "Running…" : "Run tool"} <ArrowRightIcon width={14} height={14} />
              </button>
            </form>
            {toolResult && <pre className="tool-output" aria-live="polite">{toolResult}</pre>}
          </section>

          <section className="panel account-panel">
            <div className="panel-heading">
              <div className="panel-icon" aria-hidden="true"><ShieldIcon width={18} height={18} /></div>
              <div><h2>Your account</h2><p>{user.email}</p></div>
            </div>
            <button type="button" className="account-action" onClick={() => void exportAccount()}>
              <span><DownloadIcon width={16} height={16} /></span>
              <span><b>Export your data</b><small>Download conversations, memories, and documents as JSON</small></span>
              <ArrowRightIcon width={14} height={14} />
            </button>
            <button type="button" className="account-action" onClick={onSignOut}>
              <span><LogoutIcon width={16} height={16} /></span>
              <span><b>Log out</b><small>End your session on this browser and invalidate active sessions</small></span>
              <ArrowRightIcon width={14} height={14} />
            </button>
            <button type="button" className="account-action danger-action" onClick={() => { setError(""); setDeleteOpen(true); }}>
              <span><CloseIcon width={16} height={16} /></span>
              <span><b>Delete account</b><small>Permanently remove your private data</small></span>
              <ArrowRightIcon width={14} height={14} />
            </button>
            {deleteOpen && (
              <fieldset className="delete-confirmation" aria-labelledby="delete-account-heading">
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
              </fieldset>
            )}
          </section>
        </div>
      </div>
      <div className="privacy-note">
        <span aria-hidden="true"><ShieldIcon width={18} height={18} /></span>
        <p><strong>Private workspace boundary.</strong> External email, calendar, and web search integrations are not connected in this release.</p>
      </div>
    </section>
  );
}
