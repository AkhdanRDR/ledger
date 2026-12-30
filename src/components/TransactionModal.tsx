import { useState } from 'react';
import { X } from 'lucide-react';
import { db, type Account, type Category, type TransactionType } from '../db/ledgerDb';

interface Props {
  open: boolean;
  onClose: () => void;
  accounts: Account[];
  categories: Category[];
}

export function TransactionModal({ open, onClose, accounts, categories }: Props) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<number>(accounts[0]?.id ?? 1);
  const [categoryId, setCategoryId] = useState<number>(0);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');

  if (!open) return null;

  const filteredCategories = categories.filter((c) => c.type === type);
  const activeCategoryId =
    filteredCategories.some((c) => c.id === categoryId)
      ? categoryId
      : (filteredCategories[0]?.id ?? 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Math.round(Number(amount));
    if (!numericAmount || numericAmount <= 0 || !activeCategoryId || !accountId) return;

    await db.transactions.add({
      type,
      amount: numericAmount,
      accountId,
      categoryId: activeCategoryId,
      date,
      note: note.trim(),
      createdAt: Date.now(),
    });

    setAmount('');
    setNote('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-[12px] border border-border-default bg-bg-elevated p-5"
      >
        <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
          <span className="hud-label">NEW.TRANSACTION</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1 text-text-muted hover:bg-bg-interactive hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          {(['expense', 'income'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`min-h-[40px] rounded-[6px] border text-xs font-medium uppercase tracking-wider transition ${
                type === t
                  ? t === 'income'
                    ? 'border-status-optimal/40 bg-status-optimal/12 text-status-optimal'
                    : 'border-accent-red/40 bg-accent-red/12 text-accent-red'
                  : 'border-border-subtle bg-bg-canvas text-text-muted hover:text-text-primary'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <label className="hud-label mb-1 block">Nominal (IDR)</label>
            <input
              type="number"
              min="1"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="50000"
              className="telemetry-value w-full rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-base text-text-primary outline-none focus:border-accent-blue/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="hud-label mb-1 block">Akun</label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(Number(e.target.value))}
                className="w-full rounded-[6px] border border-border-default bg-bg-canvas px-2.5 py-2 text-xs text-text-primary outline-none focus:border-accent-blue/60"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="hud-label mb-1 block">Kategori</label>
              <select
                value={activeCategoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-[6px] border border-border-default bg-bg-canvas px-2.5 py-2 text-xs text-text-primary outline-none focus:border-accent-blue/60"
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="hud-label mb-1 block">Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="telemetry-value w-full rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-accent-blue/60"
            />
          </div>

          <div>
            <label className="hud-label mb-1 block">Catatan</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Makan siang"
              className="w-full rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-accent-blue/60"
            />
          </div>
        </div>

        <button
          type="submit"
          className="mt-5 min-h-[44px] w-full rounded-[6px] border border-accent-blue/40 bg-accent-blue/12 text-xs font-medium tracking-wider text-accent-blue uppercase transition hover:bg-accent-blue/20"
        >
          Simpan Transaksi
        </button>
      </form>
    </div>
  );
}