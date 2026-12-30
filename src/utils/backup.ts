import { db, type Account, type Category, type SavingsGoal, type Transaction } from '../db/ledgerDb';

interface LedgerBackup {
  version: number;
  exportedAt: string;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  savings_goals: SavingsGoal[];
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportJSON() {
  const [accounts, categories, transactions, savings_goals] = await Promise.all([
    db.accounts.toArray(),
    db.categories.toArray(),
    db.transactions.toArray(),
    db.savings_goals.toArray(),
  ]);

  const payload: LedgerBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    accounts,
    categories,
    transactions,
    savings_goals,
  };

  downloadFile(
    JSON.stringify(payload, null, 2),
    `ledger-backup-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json'
  );
}

export async function exportCSV() {
  const [transactions, accounts, categories] = await Promise.all([
    db.transactions.orderBy('date').reverse().toArray(),
    db.accounts.toArray(),
    db.categories.toArray(),
  ]);

  const accMap = new Map(accounts.map((a) => [a.id, a.name]));
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  const rows = [
    ['Date', 'Type', 'Amount', 'Account', 'Category', 'Note'],
    ...transactions.map((t) => [
      t.date,
      t.type,
      String(t.amount),
      accMap.get(t.accountId) ?? '',
      catMap.get(t.categoryId) ?? '',
      `"${(t.note ?? '').replaceAll('"', '""')}"`,
    ]),
  ];

  const csv = rows.map((r) => r.join(',')).join('\n');
  downloadFile(
    csv,
    `ledger-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
    'text/csv;charset=utf-8;'
  );
}

export async function importJSON(file: File) {
  const data = JSON.parse(await file.text()) as LedgerBackup;
  await db.transaction(
    'rw',
    [db.accounts, db.categories, db.transactions, db.savings_goals],
    async () => {
      await Promise.all([
        db.accounts.clear(),
        db.categories.clear(),
        db.transactions.clear(),
        db.savings_goals.clear(),
      ]);
      if (data.accounts?.length) await db.accounts.bulkAdd(data.accounts);
      if (data.categories?.length) await db.categories.bulkAdd(data.categories);
      if (data.transactions?.length) await db.transactions.bulkAdd(data.transactions);
      if (data.savings_goals?.length) await db.savings_goals.bulkAdd(data.savings_goals);
    }
  );
}