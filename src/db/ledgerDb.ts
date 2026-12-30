import Dexie, { type Table } from 'dexie';

export type TransactionType = 'income' | 'expense';

export interface Account {
  id?: number;
  name: string;
  initialBalance: number;
  createdAt: number;
}

export interface Category {
  id?: number;
  name: string;
  type: TransactionType;
  color: string;
}

export interface Transaction {
  id?: number;
  type: TransactionType;
  amount: number;        // selalu bilangan bulat positif (IDR)
  accountId: number;
  categoryId: number;
  date: string;          // format YYYY-MM-DD
  note: string;
  createdAt: number;
}

export interface SavingsGoal {
  id?: number;
  name: string;
  targetAmount: number;
  savedAmount: number;
  deadline?: string;     // opsional YYYY-MM-DD
}

class LedgerDatabase extends Dexie {
  accounts!: Table<Account, number>;
  categories!: Table<Category, number>;
  transactions!: Table<Transaction, number>;
  savings_goals!: Table<SavingsGoal, number>;

  constructor() {
    super('LedgerDB');
    this.version(1).stores({
      accounts: '++id, &name',
      categories: '++id, name, type',
      transactions: '++id, type, accountId, categoryId, date, createdAt',
      savings_goals: '++id, name',
    });
  }
}

export const db = new LedgerDatabase();

export async function seedDefaults() {
  const accountCount = await db.accounts.count();
  if (accountCount === 0) {
    await db.accounts.bulkAdd([
      { name: 'Cash', initialBalance: 0, createdAt: Date.now() },
      { name: 'Bank Utama', initialBalance: 0, createdAt: Date.now() },
      { name: 'E-Wallet', initialBalance: 0, createdAt: Date.now() },
    ]);
  }

  const categoryCount = await db.categories.count();
  if (categoryCount === 0) {
    await db.categories.bulkAdd([
      { name: 'Gaji', type: 'income', color: '#5CB88A' },
      { name: 'Freelance', type: 'income', color: '#58A6FF' },
      { name: 'Makan & Minum', type: 'expense', color: '#D9534F' },
      { name: 'Transportasi', type: 'expense', color: '#E0A458' },
      { name: 'Tagihan', type: 'expense', color: '#A8A59D' },
      { name: 'Hiburan', type: 'expense', color: '#79B8FF' },
    ]);
  }
}