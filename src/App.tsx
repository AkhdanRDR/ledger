import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  Pencil,
  Plus,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { db, seedDefaults, type Account, type SavingsGoal } from './db/ledgerDb';
import { TransactionModal } from './components/TransactionModal';
import { WalletModal } from './components/WalletModal';
import { GoalDepositModal } from './components/GoalDepositModal';
import { ExpenseChart } from './components/ExpenseChart';
import { MonthYearPicker } from './components/MonthYearPicker';
import { exportCSV, exportJSON, importJSON } from './utils/backup';
import { currentMonth, formatIDR } from './utils/format';

type Tab = 'overview' | 'report' | 'goals';

export default function App() {
  const [tab, setTab] = useState<Tab>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Account | null>(null);
  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [monthFilter, setMonthFilter] = useState(currentMonth());
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    seedDefaults();
  }, []);

  const accounts = useLiveQuery(() => db.accounts.toArray(), []) ?? [];
  const categories = useLiveQuery(() => db.categories.toArray(), []) ?? [];
  const transactions = useLiveQuery(() => db.transactions.orderBy('date').reverse().toArray(), []) ?? [];
  const goals = useLiveQuery(() => db.savings_goals.toArray(), []) ?? [];

  // Tahap 3: Kalkulasi saldo real-time per akun & total bersih
  const accountBalances = useMemo(() => {
    const map = new Map<number, number>();
    for (const acc of accounts) {
      if (acc.id !== undefined) map.set(acc.id, acc.initialBalance);
    }
    for (const tx of transactions) {
      const prev = map.get(tx.accountId) ?? 0;
      map.set(tx.accountId, tx.type === 'income' ? prev + tx.amount : prev - tx.amount);
    }
    return map;
  }, [accounts, transactions]);

  const netBalance = useMemo(
    () => Array.from(accountBalances.values()).reduce((a, b) => a + b, 0),
    [accountBalances]
  );

  // Tahap 4: Filter transaksi berdasarkan bulan & kategori
  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(monthFilter)),
    [transactions, monthFilter]
  );

  const visibleTransactions = useMemo(
    () =>
      categoryFilter === 'all'
        ? monthTransactions
        : monthTransactions.filter((t) => t.categoryId === categoryFilter),
    [monthTransactions, categoryFilter]
  );

  const monthSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of monthTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [monthTransactions]);

  async function handleAddGoal() {
    const name = prompt('Nama target tabungan:');
    if (!name?.trim()) return;
    const target = Number(prompt('Target nominal (IDR):'));
    if (!target || target <= 0) return;
    await db.savings_goals.add({ name: name.trim(), targetAmount: target, savedAmount: 0 });
  }

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'report', label: 'Report', icon: BarChart3 },
    { id: 'goals', label: 'Goals', icon: Target },
  ];

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-bg-canvas text-text-primary">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden w-60 flex-col border-r border-border-subtle bg-bg-sidebar md:flex">
        <div className="border-b border-border-subtle px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-status-optimal" />
            <h1 className="text-sm font-semibold tracking-[0.2em] uppercase">Ledger</h1>
          </div>
          <p className="hud-label mt-1">SYS.LOCAL · IDR</p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-medium transition ${
                tab === id
                  ? 'border border-accent-blue/35 bg-accent-blue/12 text-accent-blue'
                  : 'border border-transparent text-text-secondary hover:bg-bg-interactive hover:text-text-primary'
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        <div className="space-y-1.5 border-t border-border-subtle p-3">
          <button
            onClick={() => setModalOpen(true)}
            className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[6px] border border-accent-blue/40 bg-accent-blue/12 text-xs font-medium text-accent-blue hover:bg-accent-blue/20"
          >
            <Plus size={15} /> Transaksi Baru
          </button>
          <div className="grid grid-cols-3 gap-1 pt-1 text-[11px] text-text-muted">
            <button onClick={exportJSON} className="flex flex-col items-center gap-1 rounded py-1.5 hover:bg-bg-interactive hover:text-text-primary">
              <Download size={13} /> JSON
            </button>
            <button onClick={exportCSV} className="flex flex-col items-center gap-1 rounded py-1.5 hover:bg-bg-interactive hover:text-text-primary">
              <FileSpreadsheet size={13} /> CSV
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center gap-1 rounded py-1.5 hover:bg-bg-interactive hover:text-text-primary">
              <Upload size={13} /> Import
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex flex-1 flex-col overflow-y-auto pb-20 md:pb-6">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-canvas/95 px-4 py-3 backdrop-blur-xs md:px-6">
          <div>
            <span className="hud-label">NET.BALANCE</span>
            <p className="telemetry-value text-xl font-medium text-text-primary md:text-2xl">
              {formatIDR(netBalance)}
            </p>
          </div>
          <MonthYearPicker value={monthFilter} onChange={setMonthFilter} />
        </header>

        <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
          {/* Ringkasan Bulanan */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[8px] border border-border-subtle bg-bg-elevated p-4">
              <span className="hud-label">INCOME · {monthFilter}</span>
              <p className="telemetry-value mt-1 text-lg text-status-optimal">{formatIDR(monthSummary.income)}</p>
            </div>
            <div className="rounded-[8px] border border-border-subtle bg-bg-elevated p-4">
              <span className="hud-label">EXPENSE · {monthFilter}</span>
              <p className="telemetry-value mt-1 text-lg text-accent-red">{formatIDR(monthSummary.expense)}</p>
            </div>
            <div className="rounded-[8px] border border-border-subtle bg-bg-elevated p-4">
              <span className="hud-label">CASHFLOW</span>
              <p className="telemetry-value mt-1 text-lg text-accent-blue">{formatIDR(monthSummary.net)}</p>
            </div>
          </section>

          {tab === 'overview' && (
            <>
              {/* Saldo per Akun */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="hud-label">WALLETS</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWallet(null);
                      setWalletModalOpen(true);
                    }}
                    className="flex items-center gap-1 rounded-[6px] border border-border-default bg-bg-elevated px-2.5 py-1 text-[11px] text-text-secondary transition hover:border-accent-blue/50 hover:text-accent-blue"
                  >
                    <Plus size={12} /> Dompet
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {accounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="group relative rounded-[8px] border border-border-subtle bg-bg-elevated px-4 py-3 transition hover:border-border-default"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="hud-label truncate">{acc.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWallet(acc);
                            setWalletModalOpen(true);
                          }}
                          className="rounded p-0.5 text-text-muted opacity-0 transition group-hover:opacity-100 hover:bg-bg-interactive hover:text-text-primary focus:opacity-100"
                          title={`Edit ${acc.name}`}
                          aria-label={`Edit ${acc.name}`}
                        >
                          <Pencil size={12} />
                        </button>
                      </div>
                      <p className="telemetry-value mt-1 text-sm text-text-primary">
                        {formatIDR(accountBalances.get(acc.id!) ?? 0)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Filter & Riwayat Transaksi */}
              <section className="rounded-[8px] border border-border-subtle bg-bg-elevated">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
                  <span className="hud-label">TRANSACTION.LOG</span>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                    className="rounded-[6px] border border-border-default bg-bg-canvas px-2 py-1 text-xs text-text-primary outline-none"
                  >
                    <option value="all">Semua Kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="divide-y divide-border-subtle">
                  {visibleTransactions.length === 0 ? (
                    <p className="px-4 py-8 text-center text-xs text-text-muted">
                      Belum ada transaksi pada filter ini.
                    </p>
                  ) : (
                    visibleTransactions.map((tx) => {
                      const cat = categories.find((c) => c.id === tx.categoryId);
                      const acc = accounts.find((a) => a.id === tx.accountId);
                      return (
                        <div key={tx.id} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-bg-interactive/40">
                          <div className="min-w-0">
                            <p className="truncate text-sm text-text-primary">
                              {tx.note || cat?.name || 'Transaksi'}
                            </p>
                            <p className="hud-label mt-0.5">
                              {tx.date} · {cat?.name} · {acc?.name}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span
                              className={`telemetry-value text-sm ${
                                tx.type === 'income' ? 'text-status-optimal' : 'text-accent-red'
                              }`}
                            >
                              {tx.type === 'income' ? '+' : '-'}{formatIDR(tx.amount)}
                            </span>
                            <button
                              onClick={() => tx.id && db.transactions.delete(tx.id)}
                              className="rounded p-1 text-text-muted hover:text-accent-red"
                              title="Hapus transaksi"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </>
          )}

          {tab === 'report' && (
            <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ExpenseChart transactions={monthTransactions} categories={categories} />
              <div className="flex flex-col justify-between rounded-[8px] border border-border-subtle bg-bg-elevated p-4">
                <div>
                  <span className="hud-label">DATA.PORTABILITY</span>
                  <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                    Seluruh catatan tersimpan lokal di perangkat. Export secara berkala untuk backup atau analisis spreadsheet.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={exportJSON}
                    className="rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-xs hover:border-accent-blue/50"
                  >
                    Export JSON
                  </button>
                  <button
                    onClick={exportCSV}
                    className="rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-xs hover:border-accent-blue/50"
                  >
                    Export CSV
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-xs hover:border-accent-blue/50"
                  >
                    Restore JSON
                  </button>
                </div>
              </div>
            </section>
          )}

          {tab === 'goals' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="hud-label">SAVINGS.GOALS</span>
                <button
                  onClick={handleAddGoal}
                  className="rounded-[6px] border border-accent-blue/40 bg-accent-blue/12 px-3 py-1.5 text-xs text-accent-blue hover:bg-accent-blue/20"
                >
                  + Target Baru
                </button>
              </div>
              {goals.length === 0 ? (
                <p className="rounded-[8px] border border-border-subtle bg-bg-elevated p-6 text-center text-xs text-text-muted">
                  Belum ada target tabungan.
                </p>
              ) : (
                goals.map((g) => {
                  const pct = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
                  return (
                    <div key={g.id} className="rounded-[8px] border border-border-subtle bg-bg-elevated p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{g.name}</span>
                        <span className="telemetry-value text-xs text-accent-blue">{pct}%</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-void">
                        <div className="h-full bg-accent-blue transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-xs text-text-secondary">
                        <span className="telemetry-value">
                          {formatIDR(g.savedAmount)} / {formatIDR(g.targetAmount)}
                        </span>
                        <button
                          onClick={() => setDepositGoal(g)}
                          className="rounded border border-border-default px-2.5 py-1 text-[11px] hover:border-accent-blue/50 hover:text-accent-blue"
                        >
                          + Setor
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          )}
        </div>
      </main>

      {/* Mobile Bottom Tactical Action Bar */}
      <nav className="fixed right-0 bottom-0 left-0 z-20 flex h-16 items-center justify-around border-t border-border-subtle bg-bg-sidebar md:hidden">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-[10px] ${
              tab === id ? 'text-accent-blue' : 'text-text-muted'
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
        <button
          onClick={() => setModalOpen(true)}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-accent-blue/40 bg-accent-blue/15 text-accent-blue"
          aria-label="Transaksi Baru"
        >
          <Plus size={20} />
        </button>
      </nav>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) importJSON(file);
          e.target.value = '';
        }}
      />

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        accounts={accounts}
        categories={categories}
      />

      <WalletModal
        open={walletModalOpen}
        wallet={editingWallet}
        onClose={() => setWalletModalOpen(false)}
      />

      <GoalDepositModal
        goal={depositGoal}
        accounts={accounts}
        accountBalances={accountBalances}
        onClose={() => setDepositGoal(null)}
      />
    </div>
  );
}