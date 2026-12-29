"use client";

import { useEffect, useState } from "react";
import { Check, Database, Download, Moon, RotateCcw, ShieldCheck, Sun } from "lucide-react";
import { useRouter } from "next/navigation";

type Settings = { currency: string; dateFormat: string; theme: string };

export function SettingsClient({ settings, sampleCount, transactionCount }: { settings: Settings; sampleCount: number; transactionCount: number }) {
  const [values, setValues] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sampleTotal, setSampleTotal] = useState(sampleCount);
  const [total, setTotal] = useState(transactionCount);
  const [resetting, setResetting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    document.documentElement.dataset.theme = values.theme;
  }, [values.theme]);

  async function save() {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save settings");
      setValues(result.settings);
      window.dispatchEvent(new CustomEvent("settings-updated", { detail: result.settings }));
      router.refresh();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3500);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save settings");
    } finally { setSaving(false); }
  }

  async function resetSample() {
    if (!window.confirm("Restore the fictional sample transactions? Existing personal transactions will stay untouched; current sample rows will be replaced.")) return;
    setResetting(true);
    setError("");
    try {
      const response = await fetch("/api/settings/reset", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not restore sample data");
      setSampleTotal(30);
      setTotal(total - sampleTotal + 30);
      router.refresh();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 3500);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not restore sample data");
    } finally { setResetting(false); }
  }

  function exportBackup() {
    const link = document.createElement("a");
    link.href = "/api/transactions/export";
    link.download = "pennywise-backup.csv";
    link.click();
  }

  return <div className="page-stack">
    <div className="page-heading"><span className="eyebrow">YOUR SPACE, YOUR RULES</span><h1>Settings<span className="heading-period">.</span></h1><p>A few small choices to make Pennywise feel like yours.</p></div>
    <div className="settings-layout">
      <div className="settings-sections">
        <section className="surface-card settings-card">
          <div className="settings-heading"><span className="settings-icon"><Database size={18} /></span><div><h2>Preferences</h2><p>Choose how your numbers are displayed.</p></div></div>
          <div className="settings-fields">
            <label className="settings-field"><span><strong>Currency</strong><small>Used across balances, charts, and exports.</small></span><select value={values.currency} onChange={(event) => setValues({ ...values, currency: event.target.value })}><option value="INR">Indian Rupee · INR ₹</option><option value="USD">US Dollar · USD $</option><option value="EUR">Euro · EUR €</option><option value="GBP">British Pound · GBP £</option></select></label>
            <label className="settings-field"><span><strong>Date format</strong><small>How transaction dates appear.</small></span><select value={values.dateFormat} onChange={(event) => setValues({ ...values, dateFormat: event.target.value })}><option value="DD MMM YYYY">04 May 2026</option><option value="MMM DD, YYYY">May 04, 2026</option><option value="YYYY-MM-DD">2026-05-04</option></select></label>
            <div className="settings-field theme-field"><span><strong>Appearance</strong><small>Pick a comfortable canvas.</small></span><div className="theme-options"><button className={`theme-option ${values.theme === "dark" ? "theme-selected" : ""}`} onClick={() => setValues({ ...values, theme: "dark" })}><Moon size={16} /> Dark</button><button className={`theme-option ${values.theme === "light" ? "theme-selected" : ""}`} onClick={() => setValues({ ...values, theme: "light" })}><Sun size={16} /> Light</button></div></div>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="settings-footer">{saved && <span className="saved-note"><Check size={15} /> Saved to your local database</span>}<button className="button button-primary button-small" disabled={saving} onClick={() => void save()}>{saving ? "Saving..." : "Save preferences"}</button></div>
        </section>
        <section className="surface-card settings-card">
          <div className="settings-heading"><span className="settings-icon"><ShieldCheck size={18} /></span><div><h2>Your local data</h2><p>Everything lives in a SQLite file on this device.</p></div></div>
          <div className="data-count-row"><div><strong>{total}</strong><span>total transactions</span></div><div><strong>{sampleTotal}</strong><span>fictional samples</span></div><div><strong>SQLite</strong><span>local database</span></div></div>
          <div className="settings-action-row"><div><strong>Export a data backup</strong><small>Download all transactions as a CSV file.</small></div><button className="button button-outline button-small" onClick={exportBackup}><Download size={15} /> Download backup</button></div>
          <div className="settings-action-row"><div><strong>Restore sample transactions</strong><small>Replace fictional demo records. Personal records stay untouched.</small></div><button className="button button-outline button-small" onClick={() => void resetSample()} disabled={resetting}><RotateCcw size={14} className={resetting ? "spin" : ""} /> {resetting ? "Restoring..." : "Restore samples"}</button></div>
        </section>
      </div>
      <aside className="surface-card privacy-card"><span className="privacy-shield"><ShieldCheck size={21} /></span><span className="eyebrow">PRIVATE BY DESIGN</span><h2>Your financial data belongs to you.</h2><p>There are no accounts, tracking pixels, cloud APIs, or bank connections. Your transactions stay in the local database on this computer.</p><div className="privacy-list"><span><i /> No external data transfers</span><span><i /> No credentials requested</span><span><i /> No paid services, ever</span></div><small>Not financial advice · Use for personal tracking</small></aside>
    </div>
  </div>;
}
