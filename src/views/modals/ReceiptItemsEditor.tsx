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
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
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
        <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-center gap-2 rounded-lg border border-slate-200/70 bg-white p-2 sm:border-0 sm:bg-transparent sm:p-0"
            >
              <input
                type="text"
                placeholder="Nama barang"
                value={item.name}
                onChange={(e) => updateRow(idx, "name", e.target.value)}
                className="col-span-12 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-5"
              />
              <input
                type="number"
                min={1}
                placeholder="Qty"
                aria-label="Jumlah item"
                value={item.qty}
                onChange={(e) => updateRow(idx, "qty", e.target.value)}
                className="col-span-3 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-center text-xs tabular-nums text-slate-900 sm:col-span-2"
              />
              <input
                type="number"
                min={0}
                placeholder="Harga satuan (Rp)"
                aria-label="Harga satuan"
                value={item.unitPrice}
                onChange={(e) => updateRow(idx, "unitPrice", e.target.value)}
                className="col-span-7 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900 sm:col-span-4"
              />
              <button
                type="button"
                aria-label="Hapus item"
                onClick={() => removeRow(idx)}
                className="col-span-2 flex justify-center rounded-md py-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2">
            <span className="text-xs font-semibold tabular-nums text-slate-600">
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
