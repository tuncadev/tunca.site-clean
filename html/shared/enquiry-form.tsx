"use client";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import translations from "./enquiry-copy.json";
import options from "../../deployment/runtime/backend/enquiry-options.json";

type Locale = keyof typeof translations;
type Mode = "contact" | "brief";
type Choice = Exclude<keyof typeof options, "stack">;
function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return <label className="enquiry-field"><span>{label}{required && <span aria-hidden="true"> *</span>}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function EnquiryForm({ mode, locale = "en", theme }: { mode: Mode; locale?: Locale; theme: "simple" | "pardus" }) {
  const c = translations[locale];
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const attempt = useRef({ body: "", id: "" });
  const [step, setStep] = useState(0);
  const [today, setToday] = useState("");
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
  const [kind, setKind] = useState("project");
  const [stack, setStack] = useState<string[]>(["unsure"]);
  const [timing, setTiming] = useState("flexible");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState<[string, string][]>([]);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) form.current?.querySelector<HTMLElement>(`[data-enquiry-step="${step}"] legend`)?.focus();
    moved.current = true;
  }, [step]);
  useEffect(() => { if (sent) feedback.current?.focus(); }, [sent]);
  const optionLabel = (key: Choice | "stack", value: string) => key === "currency" ? value :
    c.options[key][(options[key] as string[]).indexOf(value)] ?? value;
  const select = (name: Choice, label: string, value?: string, onChange?: (value: string) => void) =>
    <fieldset className={`enquiry-choice enquiry-choice-${name}`}><legend>{label}</legend>
      <div className="enquiry-choice-grid">{options[name].map(item => <label key={item}>
        <input type="radio" name={name} value={item}
          checked={onChange ? item === value : undefined}
          defaultChecked={onChange ? undefined : item === (value ?? options[name][0])}
          onChange={onChange ? () => onChange(item) : undefined} />
        <span>{optionLabel(name, item)}</span>
      </label>)}</div>
    </fieldset>;
  function chooseStack(value: string, checked: boolean) {
    setStack(previous => checked ? ["unsure", "unknown"].includes(value) ? [value] :
      [...previous.filter(item => !["unsure", "unknown"].includes(item)), value] : previous.filter(item => item !== value));
    setError("");
  }
  function valid(index: number) {
    if (mode === "brief" && index === 1 && stack.length === 0) {
      setError(c.stackRequired); setStep(index);
      requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('input[name="stack"]')?.focus());
      return false;
    }
    const scope = mode === "contact" ? form.current : form.current?.querySelector(`[data-enquiry-step="${index}"]`);
    const fields = scope?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input,textarea,select") ?? [];
    for (const field of fields) if (!field.checkValidity()) {
      if (mode === "brief") setStep(index);
      requestAnimationFrame(() => field.reportValidity());
      return false;
    }
    return true;
  }
  function go(next: number) {
    if (next > step && !valid(step)) return;
    setError("");
    if (form.current && next === 3) {
      const values = new FormData(form.current);
      const labels: Record<string, string> = { kind: c.kind, title: kind === "project" ? c.projectTitle : c.roleTitle,
        message: kind === "project" ? c.brief : c.jobBrief, projectType: c.projectType, employmentType: c.employmentType, currentState: c.currentState,
        scope: c.scope, materials: c.materials, otherStack: c.otherStack, workMode: c.workMode, location: c.location,
        hiringProcess: c.hiringProcess, currency: c.currency, budget: c.budget, compensation: c.compensation,
        timing: kind === "project" ? c.projectTiming : c.jobTiming, deadline: c.deadline, deadlineNote: c.deadlineNote };
      const rows = Object.entries(labels).flatMap(([key, label]): [string, string][] => {
        const value = String(values.get(key) || "");
        return value ? [[label, key in options ? optionLabel(key as Choice, value) : value]] : [];
      });
      rows.push([c.stack, stack.map(value => optionLabel("stack", value)).join(", ")]);
      setReview(rows);
    }
    setStep(next);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (mode === "brief" && step < 3) { go(step + 1); return; }
    for (let index = 0; index < (mode === "brief" ? 4 : 1); index++) if (!valid(index)) return;
    const node = event.currentTarget;
    const values = Object.fromEntries(new FormData(node));
    const data = { ...values, form: mode, locale, theme, ...(mode === "brief" ? { stack } : {}) };
    const serialized = JSON.stringify(data);
    if (attempt.current.body !== serialized) attempt.current = { body: serialized, id: crypto.randomUUID() };
    setBusy(true); setError("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin', signal: controller.signal, body: JSON.stringify({ ...data, requestId: attempt.current.id }) });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        setError(response.status === 429 ? c.rate : response.status === 400 ? c.validation : c.error); return;
      }
      (window as Window & { TuncaTracking?: { formSuccess: (form: HTMLFormElement) => void } }).TuncaTracking?.formSuccess(node);
      setSent(true);
    } catch { setError(c.error); }
    finally { clearTimeout(timeout); setBusy(false); }
  }
  if (sent) return <div className="enquiry enquiry-success" ref={feedback} tabIndex={-1} role="status">
    <h2>{c.successTitle}</h2><p>{c.success}</p><button type="button" onClick={() => { setSent(false); setStep(0); setKind("project"); setStack(["unsure"]); setTiming("flexible"); attempt.current = { body: "", id: "" }; }}>{c.newMessage}</button>
  </div>;
  return <form ref={form} className={`enquiry enquiry-${mode}`} data-track="public.enquiry.form" noValidate onSubmit={submit} aria-busy={busy}>
    <div className="enquiry-topline"><p className="enquiry-note">{c.required}</p>{mode === "brief" && <span className="enquiry-position" aria-hidden="true">{String(step + 1).padStart(2, "0")} / 04</span>}</div>
    {mode === "brief" && <ol className="enquiry-progress" aria-label={c.briefTitle}>{c.steps.map((label, index) => <li key={label} data-complete={index < step || undefined}>
      <button type="button" disabled={index > step || busy} aria-current={index === step ? "step" : undefined} onClick={() => go(index)}><span>{index + 1}</span>{label}</button>
    </li>)}</ol>}
    <fieldset disabled={busy} className="enquiry-body">
      <div className="enquiry-trap" aria-hidden="true"><label htmlFor={`${uid}-fax`}>Company fax</label><input id={`${uid}-fax`} name="companyFax" tabIndex={-1} autoComplete="off" /></div>
      {mode === "brief" && <>
        <fieldset data-enquiry-step="0" hidden={step !== 0} className="enquiry-step"><legend tabIndex={-1}>{c.steps[0]}</legend>
          {select("kind", c.kind, kind, setKind)}
          <Field label={kind === "project" ? c.projectTitle : c.roleTitle} required><input name="title" required maxLength={160} /></Field>
          {kind === "project" ? select("projectType", c.projectType, "unsure") : select("employmentType", c.employmentType, "flexible")}
          <Field label={kind === "project" ? c.brief : c.jobBrief} required><textarea name="message" required maxLength={4000} rows={5} /></Field>
        </fieldset>
        <fieldset data-enquiry-step="1" hidden={step !== 1} className="enquiry-step"><legend tabIndex={-1}>{c.steps[1]}</legend>
          <fieldset className="enquiry-stack"><legend>{c.stack}</legend><p className="enquiry-note">{c.stackHint}</p><div className="enquiry-checks">
            {options.stack.map(value => <label key={value}><input name="stack" type="checkbox" value={value} checked={stack.includes(value)} onChange={event => chooseStack(value, event.target.checked)} /><span>{optionLabel("stack", value)}</span></label>)}
          </div></fieldset>
          {stack.includes("other") && <Field label={c.otherStack} required><input name="otherStack" required maxLength={160} /></Field>}
          {kind === "project" ? <>
            <Field label={`${c.currentState} (${c.optional})`} hint={c.currentHint}><textarea name="currentState" maxLength={1500} rows={3} /></Field>
            <Field label={`${c.scope} (${c.optional})`}><textarea name="scope" maxLength={1500} rows={3} /></Field>
            <Field label={`${c.materials} (${c.optional})`} hint={c.materialsHint}><textarea name="materials" maxLength={1000} rows={3} /></Field>
          </> : <>
            {select("workMode", c.workMode, "flexible")}
            <Field label={`${c.location} (${c.optional})`}><input name="location" maxLength={250} /></Field>
            <Field label={`${c.hiringProcess} (${c.optional})`}><textarea name="hiringProcess" rows={3} maxLength={1000} /></Field>
          </>}
        </fieldset>
        <fieldset data-enquiry-step="2" hidden={step !== 2} className="enquiry-step"><legend tabIndex={-1}>{c.steps[2]}</legend>
          <div className="enquiry-budget">{select("currency", c.currency, "USD")}
            {kind === "project" ? select("budget", c.budget, "unsure") : <Field label={`${c.compensation} (${c.optional})`} hint={c.compensationHint}><input name="compensation" maxLength={250} /></Field>}
          </div>
          {kind === "project" && <p className="enquiry-note">{c.budgetHint}</p>}
          {select("timing", kind === "project" ? c.projectTiming : c.jobTiming, timing, setTiming)}
          {timing === "specific" && <Field label={c.deadline} required><input type="date" name="deadline" required min={today || undefined} /></Field>}
          <Field label={`${c.deadlineNote} (${c.optional})`}><textarea name="deadlineNote" rows={2} maxLength={400} /></Field>
        </fieldset>
      </>}
      <fieldset data-enquiry-step="3" hidden={mode === "brief" && step !== 3} className="enquiry-step"><legend tabIndex={-1}>{mode === "brief" ? c.steps[3] : c.contactTitle}</legend>
        <div className="enquiry-columns"><Field label={c.name} required><input name="name" autoComplete="name" required maxLength={120} /></Field>
          <Field label={c.email} required><input type="email" name="email" autoComplete="email" required maxLength={254} /></Field></div>
        {mode === "contact" ? <Field label={c.message} required><textarea name="message" required rows={5} maxLength={4000} /></Field> : <>
          <Field label={`${c.company} (${c.optional})`}><input name="company" autoComplete="organization" maxLength={160} /></Field>
          <Field label={`${c.website} (${c.optional})`}><input type="url" name="website" placeholder="https://" maxLength={500} /></Field>
          <details className="enquiry-review"><summary>{c.review}</summary><dl>{review.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>
        </>}
        <p className="enquiry-note">{c.privacy}</p>
      </fieldset>
      {error && <p className="enquiry-error" role="alert">{error}</p>}
      <div className="enquiry-actions">
        {mode === "brief" && step > 0 && <button className="enquiry-back" type="button" onClick={() => go(step - 1)}>{c.back}</button>}
        <button type="submit">{busy ? c.sending : mode === "brief" && step < 3 ? c.next : mode === "brief" ? c.send : c.sendContact}</button>
      </div>
    </fieldset>
  </form>;
}
