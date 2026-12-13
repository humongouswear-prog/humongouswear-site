"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { saveCopyReview } from "@/lib/admin/actions";
import type { CopyRow } from "@/lib/admin/copy";

type Filter = "todo" | "approved" | "notes" | "all";
const FILTERS: Filter[] = ["todo", "approved", "notes", "all"];

/** Every Arabic string with an Approve checkbox and an optional "your wording" note. Saves as you go. */
export function CopyReview({ rows: initial }: { rows: CopyRow[] }) {
  const t = useTranslations("admin.review");
  const [rows, setRows] = useState(initial);
  const [filter, setFilter] = useState<Filter>("todo");
  const [query, setQuery] = useState("");
  const searchId = useId();

  const approved = rows.filter((r) => r.status === "approved").length;
  const update = (key: string, patch: Partial<CopyRow>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "todo" && r.status === "approved") return false;
      if (filter === "approved" && r.status !== "approved") return false;
      if (filter === "notes" && !r.note) return false;
      return !q || r.en.toLowerCase().includes(q) || r.ar.includes(query.trim()) || r.key.toLowerCase().includes(q);
    });
    // Rows stay put while you work: re-filter only when the filter or search changes.
  }, [filter, query]);
  const live = new Map(rows.map((r) => [r.key, r]));
  const sections = [...new Set(shown.map((r) => r.section))];

  return (
    <div className="mt-8">
      <p className="tabular text-lead" aria-live="polite">
        {t("progress", { done: approved, total: rows.length })}
      </p>
      <div className="mt-2 h-1.5 w-full max-w-[28rem] overflow-hidden rounded-full bg-mist" aria-hidden="true">
        <div className="h-full bg-hippo" style={{ width: `${(approved / rows.length) * 100}%` }} />
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div role="group" aria-label={t("show")} className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] px-4 text-meta font-medium ${
                filter === f ? "border-ink bg-ink text-paper" : "border-mist hover:border-ink"
              }`}
            >
              {t(`filters.${f}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={searchId} className="text-meta text-stone">
            {t("search")}
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-11 w-72 max-w-full rounded-[10px] border-[1.5px] border-mist bg-paper px-3"
          />
        </div>
      </div>

      {shown.length === 0 && <p className="mt-10 text-stone">{filter === "todo" && !query ? t("allDone") : t("empty")}</p>}

      {sections.map((s) => {
        const items = shown.filter((r) => r.section === s);
        return (
          <section key={s} className="mt-10" aria-labelledby={`sec-${s}`}>
            <h2 id={`sec-${s}`} className="flex items-baseline gap-3 text-h4 font-extralight">
              {t.has(`sections.${s}`) ? t(`sections.${s}`) : s}
              <span className="tabular text-lead text-stone">{items.length}</span>
            </h2>
            <ul className="mt-4 divide-y divide-mist border-y border-mist">
              {items.map((r) => (
                <Row key={r.key} row={live.get(r.key)!} onChange={(p) => update(r.key, p)} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Row({ row, onChange }: { row: CopyRow; onChange: (p: Partial<CopyRow>) => void }) {
  const t = useTranslations("admin.review");
  const id = useId();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState(Boolean(row.note));
  const [draft, setDraft] = useState(row.note);
  const [savedNote, setSavedNote] = useState(false);

  const save = (approved: boolean, note: string | undefined, before: Partial<CopyRow>) =>
    start(async () => {
      const res = await saveCopyReview(row.key, approved, note).catch(() => ({ ok: false }));
      setError(!res.ok);
      if (!res.ok) onChange(before);
    });

  const toggle = (checked: boolean) => {
    const before = { status: row.status };
    onChange({ status: checked ? "approved" : "todo" });
    save(checked, undefined, before);
  };

  const saveNote = () => {
    const before = { note: row.note };
    onChange({ note: draft.trim() });
    save(row.status === "approved", draft, before);
    setSavedNote(true);
  };

  return (
    <li className="grid gap-3 py-5 md:grid-cols-[1fr_auto] md:gap-x-8">
      <div className="min-w-0">
        <p lang="ar" dir="rtl" className="text-start text-lead">
          {row.ar}
        </p>
        <p lang="en" dir="ltr" className="mt-1 text-start text-stone">
          {row.en}
        </p>
        <p className="mt-1 text-meta text-stone/80" dir="ltr">
          {row.key}
        </p>
        {row.status === "changed" && <p className="mt-2 text-meta font-medium text-hippo">{t("changed")}</p>}

        {editing ? (
          <div className="mt-3 flex max-w-[40rem] flex-col gap-2">
            <label htmlFor={`${id}-note`} className="text-meta font-medium">
              {t("note")}
            </label>
            <textarea
              id={`${id}-note`}
              lang="ar"
              dir="auto"
              rows={2}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setSavedNote(false);
              }}
              className="rounded-[10px] border-[1.5px] border-mist bg-paper px-3 py-2"
            />
            <div className="flex items-center gap-4">
              <button type="button" onClick={saveNote} disabled={pending || draft.trim() === row.note} className="btn btn-secondary min-h-11 disabled:opacity-50">
                {t("saveNote")}
              </button>
              {savedNote && !pending && !error && (
                <span role="status" className="text-meta text-stone">
                  {t("saved")}
                </span>
              )}
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="link mt-2 min-h-11 text-meta">
            {t("suggest")}
          </button>
        )}
        {error && (
          <p role="alert" className="mt-2 text-meta text-hippo">
            {t("failed")}
          </p>
        )}
      </div>

      <label className="flex min-h-11 cursor-pointer items-center gap-3 self-start font-medium">
        <input
          type="checkbox"
          checked={row.status === "approved"}
          onChange={(e) => toggle(e.target.checked)}
          className="size-6 cursor-pointer accent-[var(--hippo)]"
          aria-describedby={`${id}-ar`}
        />
        {t("approve")}
        <span id={`${id}-ar`} className="sr-only">
          {row.ar}
        </span>
      </label>
    </li>
  );
}
