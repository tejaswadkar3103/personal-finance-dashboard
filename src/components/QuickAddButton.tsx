"use client";

import { Plus } from "lucide-react";

export function QuickAddButton() {
  return <button className="button button-outline" onClick={() => window.dispatchEvent(new Event("open-transaction"))}><Plus size={16} /> Add transaction</button>;
}
