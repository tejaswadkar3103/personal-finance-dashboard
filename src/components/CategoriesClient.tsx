"use client";

import { FormEvent, useState } from "react";
import { BriefcaseBusiness, Check, CircleDollarSign, Clapperboard, CreditCard, HeartPulse, Pencil, Plus, Receipt, ShoppingBag, Trash2, Utensils, X } from "lucide-react";
import { useRouter } from "next/navigation";

type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  color: string;
  icon: string;
  isDefault: boolean;
  _count: { transactions: number };
};
const palette = ["#c5f36b", "#60a5fa", "#a78bfa", "#fbbf24", "#fb7185", "#34d399", "#f97316", "#94a3b8"];
const iconMap = { utensils: Utensils, "shopping-bag": ShoppingBag, "heart-pulse": HeartPulse, receipt: Receipt, briefcase: BriefcaseBusiness, income: CircleDollarSign, entertainment: Clapperboard, default: CreditCard };

export function CategoriesClient({ initialCategories }: { initialCategories: Category[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [editing, setEditing] = useState<Category | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const expenses = categories.filter((category) => category.type === "EXPENSE");
  const incomes = categories.filter((category) => category.type === "INCOME");

  function openForm(category?: Category) {
    setEditing(category ?? null);
    setError("");
    setModalOpen(true);
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = { name: String(form.get("name") ?? ""), type: String(form.get("type") ?? "EXPENSE"), color: String(form.get("color") ?? "#94a3b8") };
    try {
      const response = await fetch(editing ? `/api/categories/${editing.id}` : "/api/categories", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save category");
      const refreshed = await fetch("/api/categories");
      const data = await refreshed.json();
      if (!refreshed.ok) throw new Error(data.error ?? "Could not refresh categories");
      setCategories(data.categories);
      setModalOpen(false);
      setSuccess(`“${payload.name}” ${editing ? "updated" : "created"}.`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save category");
    } finally { setSaving(false); }
  }

  async function removeCategory(category: Category) {
    if (!window.confirm(`Delete “${category.name}”?`)) return;
    setError("");
    const response = await fetch(`/api/categories/${category.id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) { setError(result.error ?? "Could not delete category"); return; }
    setCategories((items) => items.filter((item) => item.id !== category.id));
    setSuccess(`“${category.name}” deleted.`);
  }

  function renderGroup(title: string, type: Category["type"], items: Category[]) {
    const Icon = type === "INCOME" ? ArrowTrendIcon : CreditCard;
    return <section className="surface-card category-group" key={type}>
      <div className="category-group-heading"><div><span className={`category-group-icon ${type === "INCOME" ? "icon-lime" : "icon-purple"}`}><Icon size={18} /></span><div><h2>{title}</h2><p>{items.length} categories</p></div></div><button className="button button-outline button-small" onClick={() => openForm()}><Plus size={14} /> Add category</button></div>
      <div className="category-list">{items.map((category) => {
        const CategoryIcon = iconMap[category.icon as keyof typeof iconMap] ?? (category.type === "INCOME" ? CircleDollarSign : CreditCard);
        return <article className="category-row" key={category.id}><span className="category-art" style={{ color: category.color, backgroundColor: `${category.color}18` }}><CategoryIcon size={18} /></span><div className="category-row-copy"><strong>{category.name}</strong><small>{category._count.transactions} {category._count.transactions === 1 ? "transaction" : "transactions"}{category.isDefault ? " · Default" : ""}</small></div><span className="category-color-dot" style={{ backgroundColor: category.color }} /><div className="row-actions"><button className="icon-button tiny" onClick={() => openForm(category)} aria-label={`Edit ${category.name}`} title="Edit category"><Pencil size={14} /></button>{!category.isDefault && <button className="icon-button tiny danger-hover" onClick={() => void removeCategory(category)} aria-label={`Delete ${category.name}`} title="Delete category"><Trash2 size={14} /></button>}</div></article>;
      })}</div>
    </section>;
  }

  return <div className="page-stack">
    <div className="page-heading heading-with-action"><div><span className="eyebrow">MAKE IT YOURS</span><h1>Categories<span className="heading-period">.</span></h1><p>Give every rupee a place to belong.</p></div><button className="button button-primary" onClick={() => openForm()}><Plus size={16} /> New category</button></div>
    {success && <div className="inline-success" role="status"><Check size={16} />{success}<button onClick={() => setSuccess("")} aria-label="Dismiss message"><X size={15} /></button></div>}
    {error && !modalOpen && <div className="inline-error" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
    <div className="category-groups">{renderGroup("Expense categories", "EXPENSE", expenses)}{renderGroup("Income categories", "INCOME", incomes)}</div>
    <p className="privacy-footnote"><span><span className="tiny-status" /> Categories used by transactions are protected from deletion.</span></p>
    {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="category-title"><div className="modal-heading"><div><span className="eyebrow">ORGANIZE YOUR MONEY</span><h2 id="category-title">{editing ? "Edit category" : "New category"}</h2></div><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Close dialog"><X size={19} /></button></div><form className="form-grid" onSubmit={(event) => void saveCategory(event)}><label className="field form-wide">Category name<input name="name" defaultValue={editing?.name} placeholder="e.g. Home supplies" maxLength={40} autoFocus required /></label><label className="field form-wide">Type<select name="type" defaultValue={editing?.type ?? "EXPENSE"} disabled={Boolean(editing?._count.transactions)}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select>{Boolean(editing?._count.transactions) && <small className="field-hint">Type cannot change while transactions use this category.</small>}</label><fieldset className="color-field form-wide"><legend>Color</legend><div className="color-options">{palette.map((color) => <label className={`color-choice ${editing?.color === color ? "color-active" : ""}`} key={color} style={{ backgroundColor: color }}><input type="radio" name="color" value={color} defaultChecked={editing?.color === color || (!editing && color === palette[0])} /><span className="sr-only">Choose {color}</span></label>)}</div></fieldset>{error && <p className="form-error form-wide" role="alert">{error}</p>}<div className="modal-footer form-wide"><button className="button button-quiet" type="button" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create category"}</button></div></form></section></div>}
  </div>;
}

function ArrowTrendIcon({ size }: { size: number }) {
  return <CircleDollarSign size={size} />;
}
