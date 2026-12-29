"use client";

import Papa from "papaparse";
import { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Check, ChevronDown, FileUp, LoaderCircle, ShieldCheck, Upload } from "lucide-react";
import { parseAmountToMinorUnits } from "@/lib/finance";

type CategoryOption = { id: string; name: string; type: "INCOME" | "EXPENSE" };
type ImportRow = { title: string; amount: number; type: "INCOME" | "EXPENSE"; categoryId: string; date: string; description: string; paymentMethod: string };
type Mapping = { title: string; amount: string; type: string; category: string; date: string; description: string; paymentMethod: string };
const required = ["title", "amount", "type", "category", "date"] as const;
const labels: Record<keyof Mapping, string> = { title: "Description / title", amount: "Amount", type: "Type", category: "Category", date: "Date", description: "Notes", paymentMethod: "Payment method" };
const synonyms: Record<keyof Mapping, string[]> = {
  title: ["title", "description", "name", "merchant", "transaction"],
  amount: ["amount", "value", "total"],
  type: ["type", "transaction type", "kind", "direction"],
  category: ["category", "category name"],
  date: ["date", "transaction date", "posted date"],
  description: ["notes", "memo", "details", "description"],
  paymentMethod: ["payment method", "method", "account"],
};

export function ImportClient() {
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Mapping>({ title: "", amount: "", type: "", category: "", date: "", description: "", paymentMethod: "" });
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [rowErrors, setRowErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<"choose" | "map" | "preview" | "done">("choose");
  const [summary, setSummary] = useState<{ imported: number; duplicates: number } | null>(null);

  const missingMapping = required.filter((field) => !mapping[field]);
  const previewRows = useMemo(() => rows.slice(0, 5), [rows]);

  async function chooseFile(file?: File) {
    setError("");
    setMessage("");
    setRows([]);
    setRowErrors([]);
    setSummary(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) { setError("Choose a CSV file with a .csv extension."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("This file is larger than 5 MB. Choose a smaller CSV."); return; }
    if (file.size === 0) { setError("This file is empty."); return; }
    setBusy(true);
    try {
      const parsed = await new Promise<Papa.ParseResult<Record<string, string>>>((resolve, reject) => {
        Papa.parse<Record<string, string>>(file, { header: true, skipEmptyLines: "greedy", transformHeader: (header) => header.trim(), complete: resolve, error: reject });
      });
      if (parsed.errors.length) throw new Error(`Could not read the CSV: ${parsed.errors[0].message}`);
      if (!parsed.meta.fields?.length) throw new Error("The CSV needs a header row. Include columns such as Date, Description, Amount, Type, and Category.");
      if (!parsed.data.length) throw new Error("No transactions were found below the header row.");
      if (parsed.data.length > 500) throw new Error("For safety, import at most 500 rows at a time.");
      const detected = {} as Mapping;
      (Object.keys(labels) as (keyof Mapping)[]).forEach((field) => {
        detected[field] = parsed.meta.fields!.find((header) => synonyms[field].includes(header.trim().toLowerCase())) ?? "";
      });
      const categoryResponse = await fetch("/api/import");
      const categoryData = await categoryResponse.json();
      if (!categoryResponse.ok) throw new Error(categoryData.error ?? "Could not load categories");
      setCategories(categoryData.categories);
      setFileName(file.name);
      setHeaders(parsed.meta.fields);
      setRawRows(parsed.data);
      setMapping(detected);
      setStage("map");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read this CSV file");
    } finally { setBusy(false); }
  }

  function parseDate(value: string) {
    const text = value.trim();
    const match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
    if (match) {
      const [, first, second, year] = match;
      const day = Number(first);
      const month = Number(second);
      const date = new Date(Number(year), month - 1, day);
      if (date.getFullYear() === Number(year) && date.getMonth() === month - 1 && date.getDate() === day) return date.toISOString().slice(0, 10);
      return "";
    }
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
  }

  function createPreview() {
    setError("");
    setMessage("");
    if (missingMapping.length) { setError(`Choose a CSV column for: ${missingMapping.map((field) => labels[field]).join(", ")}.`); return; }
    const parsedRows: ImportRow[] = [];
    const errors: string[] = [];
    rawRows.forEach((source, index) => {
      const rowNumber = index + 2;
      const amount = parseAmountToMinorUnits(source[mapping.amount] ?? "");
      const rawType = (source[mapping.type] ?? "").trim().toLowerCase();
      const type = ["income", "credit", "deposit", "in"].includes(rawType) ? "INCOME" : ["expense", "debit", "withdrawal", "out"].includes(rawType) ? "EXPENSE" : null;
      const date = parseDate(source[mapping.date] ?? "");
      const categoryName = (source[mapping.category] ?? "").trim();
      const category = categories.find((item) => item.name.toLowerCase() === categoryName.toLowerCase() && item.type === type);
      const title = (source[mapping.title] ?? "").trim();
      if (!title) { errors.push(`Row ${rowNumber}: missing description`); return; }
      if (amount === null) { errors.push(`Row ${rowNumber}: amount must be positive with at most 2 decimal places`); return; }
      if (!type) { errors.push(`Row ${rowNumber}: type must be Income or Expense`); return; }
      if (!date) { errors.push(`Row ${rowNumber}: date is invalid (use YYYY-MM-DD or DD/MM/YYYY)`); return; }
      if (!category) { errors.push(`Row ${rowNumber}: unknown category “${categoryName}” for this transaction type`); return; }
      parsedRows.push({
        title,
        amount,
        type,
        categoryId: category.id,
        date,
        description: mapping.description ? (source[mapping.description] ?? "").trim() : "",
        paymentMethod: mapping.paymentMethod ? (source[mapping.paymentMethod] ?? "Other").trim() || "Other" : "Other",
      });
    });
    setRows(parsedRows);
    setRowErrors(errors);
    if (errors.length || !parsedRows.length) {
      setError(errors.length ? `${errors.length} row${errors.length === 1 ? "" : "s"} need attention. Correct the CSV and choose it again before importing.` : "No valid transactions were found.");
      setStage("map");
      return;
    }
    setStage("preview");
  }

  async function confirmImport() {
    if (!rows.length) return;
    if (!window.confirm(`Import ${rows.length} transaction${rows.length === 1 ? "" : "s"} from ${fileName}? This saves data only in your local database.`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rows) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Import failed");
      setSummary({ imported: result.imported, duplicates: result.duplicates });
      setStage("done");
      setMessage(`Imported ${result.imported} transaction${result.imported === 1 ? "" : "s"}${result.duplicates ? `; skipped ${result.duplicates} duplicate${result.duplicates === 1 ? "" : "s"}` : ""}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Import failed");
    } finally { setBusy(false); }
  }

  function reset() {
    setStage("choose");
    setFileName("");
    setHeaders([]);
    setRawRows([]);
    setRows([]);
    setRowErrors([]);
    setSummary(null);
    setError("");
    setMessage("");
  }

  return <div className="page-stack">
    <div className="page-heading"><span className="eyebrow">BRING YOUR DATA ALONG</span><h1>Import transactions<span className="heading-period">.</span></h1><p>Bring a CSV into Pennywise. Your file is read in your browser and never uploaded.</p></div>
    <div className="import-layout">
      <section className="surface-card import-main">
        <div className="import-steps"><span className={stage !== "choose" ? "step-done" : "step-current"}><i>1</i> Choose file</span><span className="step-arrow"><ArrowRight size={14} /></span><span className={stage === "preview" || stage === "done" ? "step-done" : stage === "map" ? "step-current" : ""}><i>2</i> Match columns</span><span className="step-arrow"><ArrowRight size={14} /></span><span className={stage === "done" ? "step-done" : stage === "preview" ? "step-current" : ""}><i>3</i> Review & import</span></div>
        {stage === "choose" && <div className="upload-area"><span className="upload-icon"><FileUp size={23} /></span><h2>Bring your transactions</h2><p>Choose a CSV export from your current tracker. Files up to 5 MB, 500 rows.</p><label className="button button-primary file-button"><Upload size={16} />{busy ? "Reading file..." : "Choose CSV file"}<input type="file" accept=".csv,text/csv" onChange={(event) => void chooseFile(event.target.files?.[0])} disabled={busy} /></label><small>CSV files only · Data stays on this device</small></div>}
        {stage === "map" && <div className="mapping-stage"><div className="stage-heading"><div><h2>Match your columns</h2><p><strong>{fileName}</strong> · {rawRows.length} rows detected</p></div><button className="text-button" onClick={reset}>Choose another</button></div><div className="mapping-grid">{(Object.keys(labels) as (keyof Mapping)[]).map((field) => <label className="field" key={field}>{labels[field]}{required.includes(field as typeof required[number]) && <span className="required-mark"> *</span>}<span className="select-wrap"><select value={mapping[field]} onChange={(event) => setMapping({ ...mapping, [field]: event.target.value })}><option value="">Not mapped</option>{headers.map((header) => <option value={header} key={`${field}-${header}`}>{header}</option>)}</select><ChevronDown size={14} /></span></label>)}</div><div className="mapping-note"><AlertCircle size={16} /><span>Use positive amounts and mark each row as Income or Expense. Category names must match your categories.</span></div>{rowErrors.length > 0 && <div className="row-error-list"><strong>Please fix the CSV before importing:</strong>{rowErrors.slice(0, 5).map((item) => <span key={item}>{item}</span>)}{rowErrors.length > 5 && <small>And {rowErrors.length - 5} more rows.</small>}</div>}<div className="stage-actions"><button className="button button-quiet" onClick={reset}>Cancel</button><button className="button button-primary" onClick={createPreview}>Preview transactions <ArrowRight size={15} /></button></div></div>}
        {stage === "preview" && <div className="preview-stage"><div className="stage-heading"><div><h2>Looking good?</h2><p>{rows.length} rows ready to save from <strong>{fileName}</strong></p></div><button className="text-button" onClick={() => setStage("map")}>Back to mapping</button></div><div className="preview-note"><ShieldCheck size={17} /> Final duplicate check happens before anything is saved.</div><div className="table-scroll"><table className="data-table preview-table"><thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th className="text-right">AMOUNT</th></tr></thead><tbody>{previewRows.map((row, index) => <tr key={`${row.title}-${index}`}><td>{row.title}</td><td>{categories.find((category) => category.id === row.categoryId)?.name}</td><td>{row.date}</td><td className="amount-cell">{row.type === "INCOME" ? "+" : "−"}{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(row.amount / 100)}</td></tr>)}</tbody></table></div>{rows.length > 5 && <p className="preview-more">Showing 5 of {rows.length} rows.</p>}<div className="stage-actions"><button className="button button-quiet" onClick={() => setStage("map")}>Back</button><button className="button button-primary" onClick={() => void confirmImport()} disabled={busy}>{busy ? <><LoaderCircle size={15} className="spin" /> Saving...</> : <><Check size={16} /> Confirm & import {rows.length}</>}</button></div></div>}
        {stage === "done" && <div className="import-complete"><span className="complete-icon"><Check size={25} /></span><h2>All set.</h2><p>{message}</p><div className="import-result-grid"><span>Added<strong>{summary?.imported ?? 0}</strong></span><span>Duplicates skipped<strong>{summary?.duplicates ?? 0}</strong></span></div><button className="button button-primary" onClick={reset}>Import another file</button></div>}
        {error && <div className="inline-error import-error" role="alert"><AlertCircle size={16} />{error}</div>}
        {message && stage !== "done" && <div className="inline-success" role="status">{message}</div>}
      </section>
      <aside className="surface-card import-guide"><span className="guide-icon"><ShieldCheck size={20} /></span><h3>Private from start to finish.</h3><p>Your CSV is parsed in your browser, previewed on this screen, and written to your local SQLite database. Nothing is sent to a third party.</p><div className="guide-rule" /><strong>Expected columns</strong><ul><li>Date <small>YYYY-MM-DD or DD/MM/YYYY</small></li><li>Description <small>Transaction name</small></li><li>Amount <small>Positive decimal amount</small></li><li>Type <small>Income or Expense</small></li><li>Category <small>Existing category name</small></li></ul><button className="text-button" onClick={() => { const example = "Date,Description,Amount,Type,Category,Payment method\\n2026-05-04,Groceries,850.00,Expense,Food,UPI\\n2026-05-05,Salary,85000.00,Income,Salary,Bank transfer"; const blob = new Blob([example], { type: "text/csv" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "pennywise-sample.csv"; link.click(); URL.revokeObjectURL(link.href); }}>Download sample CSV <ArrowRight size={14} /></button></aside>
    </div>
  </div>;
}
