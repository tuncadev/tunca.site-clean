"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import Link from "next/link";
import { queryString, type ProjectQuery } from "@/features/projects/query";
import { primaryFilters, capabilityLabel } from "@/features/projects/presentation";
import type { FilterOption } from "@/features/projects/filter-options";

function SelectFilter({ name, label, value, options }: { name: string; label: string; value: string; options: FilterOption[] }) {
  return <label className="filter-field"><span>{label}</span><select data-track="simple.project-filters.select-1" data-track-item={name} aria-label={label} name={name} value={value} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
    {name !== "lang" && <option value="">All {label.toLowerCase()}</option>}
    {value && !options.some((item) => item.value === value) && <option value={value}>{capabilityLabel(value)}</option>}
    {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
  </select></label>;
}
export function ProjectFilters({ query, options, active }: { query: ProjectQuery; options: { capabilities: FilterOption[]; technologies: FilterOption[]; contexts: FilterOption[] }; active: boolean }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const input = form.current?.elements.namedItem("q");
    if (input instanceof HTMLInputElement) input.value = query.q;
  }, [query.q]);
  const [pending, startTransition] = useTransition();
  return <section className="filters" aria-label="Find relevant work">
    <nav className="capability-controls" aria-label="Primary capabilities">
      {primaryFilters.map((filter) => <Link data-track="simple.project-filters.link-1" data-track-item={filter.value || "all"} key={filter.value} href={`/work${queryString({ ...query, capability: filter.value })}`} scroll={false}
        aria-current={query.capability === filter.value ? "true" : undefined}>{filter.label}<span aria-hidden="true">↗</span></Link>)}
    </nav>
    <form data-track="simple.project-filters.form-1" data-track-form-kind="filter" ref={form} action="/simple/work/" method="get" aria-busy={pending} onSubmit={(event) => {
      event.preventDefault();
      const params = new URLSearchParams();
      new FormData(event.currentTarget).forEach((value, key) => { if (typeof value === "string" && value.trim() && !(key === "lang" && value === "en")) params.set(key, value.trim()); });
      startTransition(() => router.push(`/work${params.size ? `?${params}` : ""}`, { scroll: false }));
    }}>
      <div className="search-toolbar">
        <label className="search-input"><span className="sr-only">Search projects</span><span aria-hidden="true">↗</span><input data-track="simple.project-filters.input-1" type="search" name="q" defaultValue={query.q} maxLength={160} placeholder="Find a project, technology or problem" /></label>
        <button data-track="simple.project-filters.button-1" type="submit" className="search-submit">{pending ? "Searching…" : "Search"}</button>
        {active && <Link data-track="simple.project-filters.link-2" className="clear-filters" href={`/work${queryString({ q: "", capability: "", technology: "", context: "", lang: query.lang })}`} scroll={false}>Clear filters ×</Link>}
      </div>
      <details className="more-filters" open={!!query.technology || !!query.context || query.lang !== "en" || (!!query.capability && !primaryFilters.some((item) => item.value === query.capability))}>
        <summary data-track="simple.project-filters.summary-1">Refine <span>Technology, context & language</span><b aria-hidden="true">+</b></summary>
        <div className="additional-filters">
          <SelectFilter name="capability" label="Capabilities" value={query.capability} options={[...primaryFilters.filter((item) => item.value && !options.capabilities.some((option) => option.value === item.value)), ...options.capabilities]} />
          <SelectFilter name="technology" label="Technologies" value={query.technology} options={options.technologies} />
          <SelectFilter name="context" label="Contexts" value={query.context} options={[...options.contexts, { value: "unspecified", label: "Not yet specified" }]} />
          <SelectFilter name="lang" label="Content language" value={query.lang} options={[{ value: "en", label: "English" }, { value: "uk", label: "Українська" }, { value: "tr", label: "Türkçe" }, { value: "uk-ru", label: "Русский" }]} />
        </div>
      </details>
    </form>
  </section>;
}
