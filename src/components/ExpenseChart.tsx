import { ArcElement, Chart as ChartJS, Legend, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import type { Category, Transaction } from '../db/ledgerDb';
import { formatIDR } from '../utils/format';

ChartJS.register(ArcElement, Tooltip, Legend);

interface Props {
  transactions: Transaction[];
  categories: Category[];
}

export function ExpenseChart({ transactions, categories }: Props) {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totals = new Map<number, number>();

  for (const tx of expenses) {
    totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount);
  }

  const entries = Array.from(totals.entries())
    .map(([categoryId, sum]) => {
      const cat = categories.find((c) => c.id === categoryId);
      return {
        label: cat?.name ?? 'Lainnya',
        color: cat?.color ?? '#75726A',
        value: sum,
      };
    })
    .sort((a, b) => b.value - a.value);

  if (entries.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-[8px] border border-border-subtle bg-bg-elevated text-xs text-text-muted">
        Belum ada data pengeluaran pada periode ini.
      </div>
    );
  }

  return (
    <div className="rounded-[8px] border border-border-subtle bg-bg-elevated p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="hud-label">EXPENSE.BREAKDOWN</span>
        <span className="hud-label">{entries.length} CAT</span>
      </div>
      <div className="mx-auto max-w-[260px]">
        <Doughnut
          data={{
            labels: entries.map((e) => e.label),
            datasets: [
              {
                data: entries.map((e) => e.value),
                backgroundColor: entries.map((e) => e.color),
                borderColor: '#2E2E2B',
                borderWidth: 2,
              },
            ],
          }}
          options={{
            cutout: '66%',
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  color: '#A8A59D',
                  boxWidth: 10,
                  font: { family: 'JetBrains Mono, monospace', size: 11 },
                },
              },
              tooltip: {
                callbacks: {
                  label: (ctx) => ` ${formatIDR(Number(ctx.raw))}`,
                },
              },
            },
          }}
        />
      </div>
    </div>
  );
}