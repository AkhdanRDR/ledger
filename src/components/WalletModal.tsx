import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { db, type Account } from '../db/ledgerDb';

interface Props {
  open: boolean;
  wallet: Account | null; // null = create mode
  onClose: () => void;
}

export function WalletModal({ open, wallet, onClose }: Props) {
  if (!open) return null;
  return <WalletModalForm key={wallet?.id ?? 'new'} wallet={wallet} onClose={onClose} />;
}

function WalletModalForm({ wallet, onClose }: { wallet: Account | null; onClose: () => void }) {
  const [name, setName] = useState(wallet?.name ?? '');
  const [initialBalance, setInitialBalance] = useState(String(wallet?.initialBalance ?? 0));
  const [error, setError] = useState('');

  const isEdit = Boolean(wallet?.id);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Nama dompet wajib diisi.');
      return;
    }
    const numericBalance = Math.round(Number(initialBalance) || 0);

    try {
      if (isEdit && wallet?.id !== undefined) {
        await db.accounts.update(wallet.id, {
          name: trimmed,
          initialBalance: numericBalance,
        });
      } else {
        await db.accounts.add({
          name: trimmed,
          initialBalance: numericBalance,
          createdAt: Date.now(),
        });
      }
      onClose();
    } catch {
      setError('Nama dompet sudah digunakan.');
    }
  }

  async function handleDelete() {
    if (!isEdit || wallet?.id === undefined) return;
    const txCount = await db.transactions.where('accountId').equals(wallet.id).count();
    const message =
      txCount > 0
        ? `Dompet "${wallet.name}" memiliki ${txCount} transaksi. Tetap hapus dompet ini?`
        : `Hapus dompet "${wallet.name}"?`;
    if (!confirm(message)) return;
    await db.accounts.delete(wallet.id);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-[12px] border border-border-default bg-bg-elevated p-5"
      >
        <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
          <span className="hud-label">{isEdit ? 'EDIT.WALLET' : 'NEW.WALLET'}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1 text-text-muted hover:bg-bg-interactive hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="hud-label mb-1 block">Nama Dompet</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Contoh: Bank Utama, BCA, GoPay"
              className="w-full rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-accent-blue/60"
            />
          </div>

          <div>
            <label className="hud-label mb-1 block">Saldo Awal (IDR)</label>
            <input
              type="number"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              placeholder="0"
              className="telemetry-value w-full rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue/60"
            />
          </div>

          {error && <p className="text-xs text-accent-red">{error}</p>}
        </div>

        <div className="mt-5 flex items-center gap-2">
          {isEdit && (
            <button
              type="button"
              onClick={handleDelete}
              className="flex min-h-[40px] items-center justify-center rounded-[6px] border border-accent-red/40 bg-accent-red/10 px-3 text-accent-red transition hover:bg-accent-red/20"
              title="Hapus dompet"
              aria-label="Hapus dompet"
            >
              <Trash2 size={15} />
            </button>
          )}
          <button
            type="submit"
            className="min-h-[40px] flex-1 rounded-[6px] border border-accent-blue/40 bg-accent-blue/12 text-xs font-medium tracking-wider text-accent-blue uppercase transition hover:bg-accent-blue/20"
          >
            {isEdit ? 'Simpan Perubahan' : 'Tambah Dompet'}
          </button>
        </div>
      </form>
    </div>
  );
}
