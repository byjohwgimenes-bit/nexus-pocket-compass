import accounts from './data/accounts.json';
import transactions from './data/transactions.json';
import { importedSource, type Snapshot, type Transaction } from './types';

const categories = {
  FOOD_AND_DRINK: ['Alimentação', 'consumption'],
  GENERAL_MERCHANDISE: ['Compras', 'consumption'],
  TRANSPORTATION: ['Transporte', 'consumption'],
  TRAVEL: ['Viagens', 'consumption'],
  RENT_AND_UTILITIES: ['Moradia e serviços', 'consumption'],
  PERSONAL_CARE: ['Cuidados pessoais', 'consumption'],
  LOAN_PAYMENTS: ['Pagamentos de dívidas', 'debt_payment'],
  TRANSFER_IN: ['Transferências recebidas', 'transfer'],
  TRANSFER_OUT: ['Transferências enviadas', 'transfer'],
} satisfies Record<string, [string, NonNullable<Transaction['kind']>]>;

export const importedSnapshot: Snapshot = {
  source: importedSource,
  period: { start: '2026-09-08', end: '2026-12-07' },
  fetchedAt: '2026-12-07',
  partial: false,
  warnings: [],
  accounts: accounts.map(({ id, name, type, balances }) => ({
    id, name, type, mask: null,
    balance: balances.current,
    available: balances.available,
    currency: balances.iso_currency_code ?? balances.unofficial_currency_code,
    limit: balances.limit,
  })),
  transactions: transactions.map((transaction): Transaction => {
    const [category, kind] = categories[transaction.category as keyof typeof categories]
      ?? [transaction.category, 'other'];
    return { ...transaction, category, kind };
  }).sort((a, b) => b.date.localeCompare(a.date)),
};
