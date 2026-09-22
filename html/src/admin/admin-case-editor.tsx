"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { CaseFile, CaseSummary } from "../../scripts/case-file";
import { slugify } from "./slugify";
import "./admin.css";

const LOCALES: { key: string; label: string }[] = [
  { key: "en", label: "English" },
  { key: "uk", label: "Українська" },
  { key: "tr", label: "Türkçe" },
  { key: "uk-ru", label: "Русский" },
];

const FACT_KEYS = ["primary"] as const;
type FactKey = (typeof FACT_KEYS)[number];

const ALL_CATEGORIES = ["web", "commerce", "ai", "automation", "applications", "desktop"];

type LoadState = "idle" | "loading" | "ready" | "error";

export function AdminCaseEditor() {
  const [summaries, setSummaries] = useState<CaseSummary[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [caseData, setCaseData] = useState<CaseFile | null>(null);
  const [originalData, setOriginalData] = useState<CaseFile | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeLocale, setActiveLocale] = useState("en");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const dirty = useMemo(() => {
    if (!caseData || !originalData) return false;
    return JSON.stringify(caseData) !== JSON.stringify(originalData);
  }, [caseData, originalData]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/cases")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load the project list.");
        return response.json();
      })
      .then((body: { cases: CaseSummary[] }) => {
        if (!cancelled) setSummaries(body.cases);
      })
      .catch((error: unknown) => {
        if (!cancelled) setListError(error instanceof Error ? error.message : "Could not load the project list.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (!saveMessage) return;
    const timer = setTimeout(() => setSaveMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [saveMessage]);

  function loadProject(slug: string) {
    setSelectedSlug(slug);
    setCaseData(null);
    setOriginalData(null);
    setActiveLocale("en");
    setSaveError(null);
    setSaveMessage(null);
    setLoadState("loading");
    setLoadError(null);

    fetch(`/api/admin/cases/${slug}`)
      .then((response) => {
        if (!response.ok) throw new Error("Could not load this project.");
        return response.json();
      })
      .then((body: { case: CaseFile }) => {
        setCaseData(body.case);
        setOriginalData(body.case);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        setLoadState("error");
        setLoadError(error instanceof Error ? error.message : "Could not load this project.");
      });
  }

  function selectProject(slug: string) {
    if (slug === selectedSlug) return;
    if (dirty && !window.confirm("You have unsaved changes. Discard them and switch projects?")) return;
    loadProject(slug);
  }

  async function createProject() {
    const title = newTitle.trim();
    const slug = newSlug.trim();
    if (!title || !slug) {
      setCreateError("Both a title and a slug are required.");
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const response = await fetch("/api/admin/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, title }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not create the project.");
      const created: CaseFile = body.case;
      setSummaries((prev) => {
        const summary: CaseSummary = {
          slug: created.slug, title: created.locales.en.title, order: created.order,
          published: created.published, featured: created.featured, featuredSecondary: created["featured-secondary"],
          categoryIds: created.categoryIds,
        };
        return prev ? [...prev, summary].sort((a, b) => a.order - b.order) : [summary];
      });
      setShowCreateForm(false);
      setNewTitle("");
      setNewSlug("");
      setSlugTouched(false);
      if (dirty && !window.confirm("You have unsaved changes. Discard them and open the new project?")) return;
      loadProject(created.slug);
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : "Could not create the project.");
    } finally {
      setCreating(false);
    }
  }

  function updateTopLevel<K extends keyof CaseFile>(key: K, value: CaseFile[K]) {
    setCaseData((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function toggleCategory(id: string) {
    setCaseData((prev) => {
      if (!prev) return prev;
      const categoryIds = prev.categoryIds.includes(id)
        ? prev.categoryIds.filter((entry) => entry !== id)
        : [...prev.categoryIds, id];
      return { ...prev, categoryIds };
    });
  }

  function updateLocaleField(field: "tag" | "title" | "summary" | "imageAlt", value: string) {
    setCaseData((prev) => {
      if (!prev) return prev;
      const locale = prev.locales[activeLocale];
      if (!locale) return prev;
      return { ...prev, locales: { ...prev.locales, [activeLocale]: { ...locale, [field]: value } } };
    });
  }

  function updateFact(factKey: FactKey, field: "label" | "value", value: string) {
    setCaseData((prev) => {
      if (!prev) return prev;
      const locale = prev.locales[activeLocale];
      if (!locale) return prev;
      return {
        ...prev,
        locales: {
          ...prev.locales,
          [activeLocale]: {
            ...locale,
            facts: { ...locale.facts, [factKey]: { ...locale.facts[factKey], [field]: value } },
          },
        },
      };
    });
  }

  async function handleSave(nextData: CaseFile | null = caseData) {
    if (!nextData || !selectedSlug) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const response = await fetch(`/api/admin/cases/${selectedSlug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextData),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save the project.");
      setCaseData(body.case);
      setOriginalData(body.case);
      setSaveMessage("Saved. Rebuild previews to see the changes in Simple and Surprise.");
      setSummaries((prev) =>
        prev
          ? prev.map((summary) =>
              summary.slug === selectedSlug
                ? {
                    ...summary,
                    title: body.case.locales.en?.title ?? summary.title,
                    order: body.case.order,
                    published: body.case.published,
                    archived: body.case.archived === true,
                    featured: body.case.featured,
                    featuredSecondary: body.case["featured-secondary"],
                  }
                : summary,
            )
          : prev,
      );
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save the project.");
    } finally {
      setSaving(false);
    }
  }

  const filteredSummaries = useMemo(() => {
    if (!summaries) return null;
    const term = search.trim().toLowerCase();
    if (!term) return summaries;
    return summaries.filter(
      (summary) => summary.title.toLowerCase().includes(term) || summary.slug.toLowerCase().includes(term),
    );
  }, [summaries, search]);

  const currentLocale = caseData?.locales[activeLocale] ?? caseData?.locales.en ?? null;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-head">
          <p className="eyebrow">Local content tool</p>
          <h1>Project editor</h1>
          <p className="admin-hint">Edits write directly to each project&rsquo;s case.json file.</p>
          <label className="admin-search">
            <span className="sr-only">Filter projects</span>
            <input
              type="search"
              placeholder="Filter projects…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="admin-new-toggle"
            onClick={() => {
              setShowCreateForm((value) => !value);
              setCreateError(null);
            }}
          >
            {showCreateForm ? "Cancel" : "+ New case"}
          </button>
          {showCreateForm && (
            <form
              className="admin-new-form"
              onSubmit={(event) => {
                event.preventDefault();
                createProject();
              }}
            >
              <label>
                <span className="admin-field-label">Title</span>
                <input
                  autoFocus
                  value={newTitle}
                  onChange={(event) => {
                    const value = event.target.value;
                    setNewTitle(value);
                    if (!slugTouched) setNewSlug(slugify(value));
                  }}
                />
              </label>
              <label>
                <span className="admin-field-label">Slug</span>
                <input
                  value={newSlug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setNewSlug(slugify(event.target.value));
                  }}
                />
              </label>
              {createError && <p className="admin-status admin-status-error">{createError}</p>}
              <button type="submit" className="button admin-new-submit" disabled={creating}>
                {creating ? "Creating…" : "Create case"}
              </button>
            </form>
          )}
        </div>
        <ul className="admin-project-list">
          {listError && <li className="admin-list-message admin-status-error">{listError}</li>}
          {!summaries && !listError && <li className="admin-list-message">Loading projects…</li>}
          {filteredSummaries?.length === 0 && <li className="admin-list-message">No projects match.</li>}
          {filteredSummaries?.map((summary) => (
            <li key={summary.slug}>
              <button
                type="button"
                className={summary.slug === selectedSlug ? "is-active" : ""}
                onClick={() => selectProject(summary.slug)}
              >
                <span className="admin-project-order">{String(summary.order).padStart(3, "0")}</span>
                <span className="admin-project-name">{summary.title}</span>
                <span className="admin-project-flags">
                  {summary.featured === 1 && (
                    <span className="admin-flag admin-flag-featured" title="Featured">
                      ★
                    </span>
                  )}
                  {summary.featuredSecondary === 1 && (
                    <span className="admin-flag" title="Featured (secondary)">
                      ☆
                    </span>
                  )}
                  {summary.archived && <span className="admin-flag" title="Archived — hidden from public views">Archived</span>}
                  {!summary.published && (
                    <span className="admin-flag admin-flag-draft" title="Unpublished">
                      ●
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="admin-panel">
        {!selectedSlug && <p className="admin-empty">Select a project on the left to edit its details.</p>}
        {selectedSlug && loadState === "loading" && <p className="admin-empty">Loading…</p>}
        {selectedSlug && loadState === "error" && <p className="admin-empty admin-status-error">{loadError}</p>}

        {caseData && currentLocale && (
          <>
            <header className="admin-panel-head">
              <div>
                <p className="eyebrow">{caseData.slug}</p>
                <h2>{caseData.locales.en?.title ?? caseData.slug}</h2>
              </div>
              <div className="admin-panel-actions">
                {saveError && <span className="admin-status admin-status-error">{saveError}</span>}
                {saveMessage && !saveError && <span className="admin-status admin-status-ok">{saveMessage}</span>}
                <button type="button" className="admin-archive" disabled={saving} onClick={() => handleSave({ ...caseData, archived: !caseData.archived })}>
                  {caseData.archived ? "Restore case" : "Archive case"}
                </button>
                <button type="button" className="button admin-save" disabled={!dirty || saving} onClick={() => handleSave()}>
                  {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
                </button>
              </div>
            </header>

            <p className="admin-hint" style={{ paddingInline: "var(--space-5)" }}>
              {caseData.archived ? "Archived: excluded from both public views, even if Published is checked. Restore to use its publication settings again." : "Archive saves current edits and hides this case from both public views. All files are kept."} Rebuild previews after archiving or restoring.
            </p>
            <div className="admin-fields-grid">
              <label>
                <span className="admin-field-label">Order</span>
                <input
                  type="number"
                  value={caseData.order}
                  onChange={(event) => updateTopLevel("order", Number(event.target.value))}
                />
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={caseData.published}
                  onChange={(event) => updateTopLevel("published", event.target.checked)}
                />
                Published
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={caseData.featured === 1}
                  onChange={(event) => updateTopLevel("featured", event.target.checked ? 1 : 0)}
                />
                Featured
              </label>
              <label className="admin-checkbox">
                <input
                  type="checkbox"
                  checked={caseData["featured-secondary"] === 1}
                  onChange={(event) => updateTopLevel("featured-secondary", event.target.checked ? 1 : 0)}
                />
                Featured (secondary)
              </label>
              <label className="admin-field-wide">
                <span className="admin-field-label">Git repository URL</span>
                <input
                  type="url"
                  placeholder="https://github.com/…"
                  value={caseData.git ?? ""}
                  onChange={(event) => updateTopLevel("git", event.target.value)}
                />
              </label>
              <div className="admin-field-wide">
                <span className="admin-field-label">Categories</span>
                <div className="admin-chip-row">
                  {ALL_CATEGORIES.map((id) => (
                    <label key={id} className={`admin-chip ${caseData.categoryIds.includes(id) ? "is-checked" : ""}`}>
                      <input
                        type="checkbox"
                        checked={caseData.categoryIds.includes(id)}
                        onChange={() => toggleCategory(id)}
                      />
                      {id}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="admin-locale-tabs" role="tablist" aria-label="Content language">
              {LOCALES.map((locale) => (
                <button
                  key={locale.key}
                  type="button"
                  role="tab"
                  aria-selected={activeLocale === locale.key}
                  className={activeLocale === locale.key ? "is-active" : ""}
                  onClick={() => setActiveLocale(locale.key)}
                >
                  {locale.label}
                </button>
              ))}
            </div>

            <div className="admin-locale-fields">
              <label>
                <span className="admin-field-label">Tag</span>
                <input value={currentLocale.tag} onChange={(event) => updateLocaleField("tag", event.target.value)} />
              </label>
              <label>
                <span className="admin-field-label">Title</span>
                <input value={currentLocale.title} onChange={(event) => updateLocaleField("title", event.target.value)} />
              </label>
              <label className="admin-field-wide">
                <span className="admin-field-label">Summary</span>
                <textarea
                  rows={4}
                  value={currentLocale.summary}
                  onChange={(event) => updateLocaleField("summary", event.target.value)}
                />
              </label>
              <label className="admin-field-wide">
                <span className="admin-field-label">Image alt text</span>
                <input
                  value={currentLocale.imageAlt}
                  onChange={(event) => updateLocaleField("imageAlt", event.target.value)}
                />
              </label>

              <div className="admin-facts admin-field-wide">
                {FACT_KEYS.map((factKey) => (
                  <div className="admin-fact" key={factKey}>
                    <span className="admin-field-label admin-fact-name">{factKey}</span>
                    <label>
                      <span className="admin-field-label">Label</span>
                      <input
                        value={currentLocale.facts[factKey].label}
                        onChange={(event) => updateFact(factKey, "label", event.target.value)}
                      />
                    </label>
                    <label>
                      <span className="admin-field-label">Value</span>
                      <input
                        value={currentLocale.facts[factKey].value}
                        onChange={(event) => updateFact(factKey, "value", event.target.value)}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
