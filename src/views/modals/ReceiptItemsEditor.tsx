"use client";

import { Plus, Trash2 } from "lucide-react";
import { formatRupiah } from "@/lib/format";

export interface DraftReceiptItem {
  name: string;
  qty: string;
  unitPrice: string;
}

interface ReceiptItemsEditorProps {
  items: DraftReceiptItem[];
  onChange: (next: DraftReceiptItem[]) => void;
  onApplyTotalToAmount: (total: number) => void;
}

export function ReceiptItemsEditor({
  items,
  onChange,
  onApplyTotalToAmount,
}: ReceiptItemsEditorProps) {
  const itemsTotal = items.reduce((sum, item) => {
    const q = Math.max(1, Number(item.qty) || 1);
    const p = Math.max(0, Number(item.unitPrice) || 0);
    return sum + q * p;
  }, 0);

  const addRow = () => onChange([...items, { name: "", qty: "1", unitPrice: "" }]);

  const updateRow = (index: number, field: keyof DraftReceiptItem, value: string) => {
    onChange(items.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  };

  const removeRow = (index: number) => {
    onChange(items.filter((_, idx) => idx !== index));
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700">
          Rincian Item Barang (Nota Toko / Marketplace)
        </label>
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
        >
          <Plus className="h-3.5 w-3.5" /> Tambah Item
        </button>
      </div>

      {items.length > 0 && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 items-center gap-2">
              <input
                type="text"
                placeholder="Nama barang"
                value={item.name}
                onChange={(e) => updateRow(idx, "name", e.target.value)}
                className="col-span-5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <input
                type="number"
                min={1}
                placeholder="Qty"
                value={item.qty}
                onChange={(e) => updateRow(idx, "qty", e.target.value)}
                className="col-span-2 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-center text-xs tabular-nums text-slate-900"
              />
              <input
                type="number"
                min={0}
                placeholder="Harga satuan"
                value={item.unitPrice}
                onChange={(e) => updateRow(idx, "unitPrice", e.target.value)}
                className="col-span-4 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
              />
              <button
                type="button"
                onClick={() => removeRow(idx)}
                className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          <div className="flex items-center justify-between border-t border-slate-200 pt-2">
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              Total Item: {formatRupiah(itemsTotal)}
            </span>
            {itemsTotal > 0 && (
              <button
                type="button"
                onClick={() => onApplyTotalToAmount(itemsTotal)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Pakai sebagai Nominal Utama
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
