import { useState } from 'react';
import { X } from 'lucide-react';
import { db, type Account, type SavingsGoal } from '../db/ledgerDb';
import { formatIDR } from '../utils/format';

interface Props {
  goal: SavingsGoal | null;
  accounts: Account[];
  accountBalances: Map<number, number>;
  onClose: () => void;
}

export function GoalDepositModal({ goal, accounts, accountBalances, onClose }: Props) {
  if (!goal) return null;
  return (
    <GoalDepositForm
      key={goal.id}
      goal={goal}
      accounts={accounts}
      accountBalances={accountBalances}
      onClose={onClose}
    />
  );
}

function GoalDepositForm({
  goal,
  accounts,
  accountBalances,
  onClose,
}: {
  goal: SavingsGoal;
  accounts: Account[];
  accountBalances: Map<number, number>;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<number>(accounts[0]?.id ?? 0);

  const activeAccountId = accounts.some((a) => a.id === accountId)
    ? accountId
    : (accounts[0]?.id ?? 0);

  const pct = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!goal?.id) return;
    const numericAmount = Math.round(Number(amount));
    if (!numericAmount || numericAmount <= 0 || !activeAccountId) return;

    await db.transaction(
      'rw',
      [db.savings_goals, db.transactions, db.categories],
      async () => {
        let savingsCategory = await db.categories
          .where('name')
          .equals('Tabungan')
          .filter((c) => c.type === 'expense')
          .first();

        if (!savingsCategory) {
          const newCatId = await db.categories.add({
            name: 'Tabungan',
            type: 'expense',
            color: '#58A6FF',
          });
          savingsCategory = { id: newCatId, name: 'Tabungan', type: 'expense', color: '#58A6FF' };
        }

        await db.transactions.add({
          type: 'expense',
          amount: numericAmount,
          accountId: activeAccountId,
          categoryId: savingsCategory.id!,
          date: new Date().toISOString().slice(0, 10),
          note: `Setor Goal: ${goal.name}`,
          createdAt: Date.now(),
        });

        await db.savings_goals.update(goal.id!, {
          savedAmount: goal.savedAmount + numericAmount,
        });
      }
    );

    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-[12px] border border-border-default bg-bg-elevated p-5"
      >
        <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
          <span className="hud-label">GOAL.DEPOSIT</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1 text-text-muted hover:bg-bg-interactive hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mb-4 rounded-[8px] border border-border-subtle bg-bg-canvas p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-primary">{goal.name}</span>
            <span className="telemetry-value text-xs text-accent-blue">{pct}%</span>
          </div>
          <p className="telemetry-value mt-1 text-xs text-text-secondary">
            {formatIDR(goal.savedAmount)} / {formatIDR(goal.targetAmount)}
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="hud-label mb-1 block">Nominal Setor (IDR)</label>
            <input
              type="number"
              min="1"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100000"
              className="telemetry-value w-full rounded-[6px] border border-border-default bg-bg-canvas px-3 py-2 text-base text-text-primary outline-none focus:border-accent-blue/60"
            />
          </div>

          <div>
            <label className="hud-label mb-1 block">Sumber Dompet</label>
            {accounts.length === 0 ? (
              <p className="rounded-[6px] border border-accent-red/30 bg-accent-red/10 px-3 py-2 text-xs text-accent-red">
                Belum ada dompet. Tambahkan dompet terlebih dahulu di tab Overview.
              </p>
            ) : (
              <select
                value={activeAccountId}
                onChange={(e) => setAccountId(Number(e.target.value))}
                className="telemetry-value w-full rounded-[6px] border border-border-default bg-bg-canvas px-2.5 py-2 text-xs text-text-primary outline-none focus:border-accent-blue/60"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatIDR(accountBalances.get(a.id!) ?? 0)})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={accounts.length === 0}
          className="mt-5 min-h-[42px] w-full rounded-[6px] border border-accent-blue/40 bg-accent-blue/12 text-xs font-medium tracking-wider text-accent-blue uppercase transition hover:bg-accent-blue/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Setor ke Target
        </button>
      </form>
    </div>
  );
}
