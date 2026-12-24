"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

import { ArrowRightIcon, CloseIcon, DocumentIcon, SearchIcon, ShieldIcon, UploadIcon } from "@/components/icons";
import { api } from "@/lib/api";
import type { DocumentFile, Source } from "@/types";

function extensionBadge(filename: string): string {
  const ext = filename.includes(".") ? filename.split(".").pop()?.toUpperCase() : "";
  return ext ? ext.slice(0, 4) : "DOC";
}

export function DocumentsPanel() {
  const [rows, setRows] = useState<DocumentFile[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Source[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try { setRows(await api.documents()); } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load documents."); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const saved = await api.uploadDocument(file);
      setRows((current) => [saved, ...current]);
      if (fileRef.current) fileRef.current.value = "";
      setResults([]);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not upload this file."); }
    finally { setBusy(false); }
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;
    setBusy(true);
    setError("");
    try { setResults(await api.searchDocuments(query.trim())); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Search failed."); }
    finally { setBusy(false); }
  }

  async function remove(id: string) {
    try { await api.deleteDocument(id); setRows((current) => current.filter((row) => row.id !== id)); setResults((current) => current.filter((item) => item.document_id !== id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete this document."); }
  }

  async function reindex(id: string) {
    try { await api.reindexDocument(id); setError(""); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not reindex this document."); }
  }

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Personal library</p>
          <h1>Knowledge base</h1>
          <p className="page-description">Upload TXT, Markdown, CSV, PDF, Word, Excel, PowerPoint, and image files for search and analysis.</p>
        </div>
        <div className="heading-orb" aria-hidden="true"><DocumentIcon width={22} height={22} /></div>
      </div>
      {error && <div className="notice notice-error" role="alert">{error}</div>}
      <div className="content-grid docs-grid">
        <form className="panel upload-panel" onSubmit={upload}>
          <div className="panel-heading">
            <div className="panel-icon" aria-hidden="true"><UploadIcon width={18} height={18} /></div>
            <div><h2>Add a document or image</h2><p>TXT, CSV, PDF, Office, PNG, JPG, WEBP, TIFF, BMP</p></div>
          </div>
          <label className="file-drop" htmlFor="document-file">
            <span className="upload-icon" aria-hidden="true"><UploadIcon width={18} height={18} /></span>
            <strong>Choose a file to upload</strong>
            <span>Text is extracted for search and analysis · up to 1 MiB by default</span>
            <input ref={fileRef} id="document-file" type="file" accept=".txt,.md,.csv,.pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.webp,.tif,.tiff,.bmp" required />
          </label>
          <button type="submit" className="button button-primary full-button" disabled={busy}>{busy ? "Working…" : "Upload and index"}</button>
          <p className="form-caption">Files are stored in your workspace session and can be removed below.</p>
        </form>
        <form className="panel search-panel" onSubmit={search}>
          <div className="panel-heading">
            <div className="panel-icon" aria-hidden="true"><SearchIcon width={18} height={18} /></div>
            <div><h2>Search your documents</h2><p>Exact and related keyword matching</p></div>
          </div>
          <label htmlFor="knowledge-query">Search terms</label>
          <div className="search-input-row">
            <input id="knowledge-query" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={500} placeholder="e.g. project goals for Q4" />
            <button type="submit" className="button button-dark" disabled={busy || !query.trim()}>
              Search <ArrowRightIcon width={14} height={14} />
            </button>
          </div>
          {results.length > 0 ? (
            <div className="search-results" aria-live="polite">
              {results.map((result) => (
                <article key={`${result.document_id}-${result.excerpt}`}>
                  <strong><DocumentIcon width={14} height={14} /> {result.filename}</strong>
                  <p>{result.excerpt}</p>
                </article>
              ))}
            </div>
          ) : <p className="search-empty">Search results will appear here. The same account-scoped search is available in chat.</p>}
        </form>
      </div>
      <section className="panel document-list-panel">
        <div className="panel-heading list-heading">
          <div><h2>Your documents</h2><p>Content is isolated to your account</p></div>
          <span className="count-metric">{rows.length}</span>
        </div>
        {rows.length === 0 ? (
          <div className="empty-state small-empty">
            <div><DocumentIcon width={20} height={20} /></div>
            <strong>No documents yet</strong>
            <p>Upload a document or image to make its contents searchable in chat.</p>
          </div>
        ) : (
          <div className="document-list">
            {rows.map((document) => (
              <article key={document.id} className="document-row">
                <div className="file-icon">{extensionBadge(document.filename)}</div>
                <div className="document-main">
                  <strong>{document.filename}</strong>
                  <span>Added {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(document.created_at))}</span>
                </div>
                <button type="button" className="text-button reindex-button" onClick={() => void reindex(document.id)}>Reindex</button>
                <button type="button" className="icon-button remove-doc" aria-label={`Delete ${document.filename}`} onClick={() => void remove(document.id)}>
                  <CloseIcon width={15} height={15} />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
      <div className="privacy-note">
        <span aria-hidden="true"><ShieldIcon width={18} height={18} /></span>
        <p><strong>Search that stays yours.</strong> Documents and their extracted passages are scoped strictly to your account.</p>
      </div>
    </section>
  );
}
