import { describe, expect, it } from 'vitest';
import { importedSnapshot } from './imported';
import { expenseCategories, flowBuckets, runFinancialTool, sumAmounts, totals } from './logic';
import { snapshotSchema } from './types';

describe('Amostra importada do Plaid Sandbox', () => {
  const snapshot = importedSnapshot;
  const { accounts, transactions } = snapshot;

  it('carrega 14 contas e 50 transações em USD, com 50 vínculos válidos', () => {
    expect(snapshotSchema.safeParse(snapshot).success).toBe(true);
    expect(accounts).toHaveLength(14);
    expect(transactions).toHaveLength(50);
    const accountIds = new Set(accounts.map(a => a.id));
    expect(accountIds.size).toBe(14);
    expect(new Set(transactions.map(t => t.id)).size).toBe(50);
    expect(transactions.filter(t => accountIds.has(t.accountId))).toHaveLength(50);
    expect(new Set([...accounts, ...transactions].map(entry => entry.currency))).toEqual(new Set(['USD']));
  });

  it('concilia direção, contagens e totais no período', () => {
    const positive = transactions.filter(t => t.amount > 0);
    const negative = transactions.filter(t => t.amount < 0);
    expect(positive).toHaveLength(44);
    expect(negative).toHaveLength(6);
    expect(sumAmounts(positive)).toBe(33464.71);
    expect(Math.abs(sumAmounts(negative))).toBe(1512.66);
    expect(totals(snapshot, 'USD')).toMatchObject({ expense: 33464.71, income: 1512.66 });
  });

  it('separa ativos, investimentos, dívidas e limites no cálculo do patrimônio', () => {
    const metrics = totals(snapshot, 'USD');
    expect(metrics.assets).toBe(62589);
    expect(metrics.investments).toBeCloseTo(23952.7405, 4);
    expect(metrics.debts).toBeCloseTo(163705.89);
    expect(metrics.creditLimit).toBe(73148);
    expect(metrics.balance).toBeCloseTo(-77164.1495, 4);
  });

  it('inclui os extremos do período no fluxo e distingue consumo, dívidas e transferências', () => {
    const buckets = flowBuckets(snapshot, 'USD');
    expect(buckets[0]?.date).toBe('2026-09-08');
    expect(buckets.at(-1)?.end).toBe('2026-12-07');
    expect(buckets.reduce((sum, bucket) => sum + bucket.expense, 0)).toBeCloseTo(33464.71);
    expect(buckets.reduce((sum, bucket) => sum + bucket.income, 0)).toBeCloseTo(1512.66);
    expect(expenseCategories(snapshot, 'USD').reduce((sum, [, value]) => sum + value, 0)).toBeCloseTo(6604.21);
    expect(sumAmounts(transactions.filter(t => t.kind === 'debt_payment'))).toBe(6310.5);
    expect(sumAmounts(transactions.filter(t => t.kind === 'transfer' && t.amount > 0))).toBe(20550);
  });

  it.each([
    ['Qual é o saldo das minhas contas?', 'get_account_balances', ['62.589,00', '163.705,89', '73.148,00']],
    ['Quais são as últimas movimentações?', 'list_transactions', ['50 movimentações', '33.464,71', '1.512,66']],
    ['Quais são as despesas por categoria?', 'get_expense_summary', ['6.604,21', '6.310,50', '20.550,00']],
    ['Quais foram as maiores despesas?', 'get_largest_expenses', ['KFC', '500,00']],
    ['Quais padrões de gastos aparecem?', 'get_spending_patterns', ['1.565,32', '6.310,50', '1.535,19', '35,19']],
  ] as const)('responde com dados e procedência a %s', (question, tool, amounts) => {
    const answer = runFinancialTool(question, snapshot);
    expect(answer).toMatchObject({
      tool, source: 'Plaid Sandbox — Dados importados', period: '08/09/2026 a 07/12/2026', currency: 'USD', error: false,
    });
    for (const amount of amounts) expect(answer.text).toContain(amount);
    if (tool === 'get_largest_expenses') expect(answer.text).not.toContain('AUTOMATIC PAYMENT');
  });

  it('mantém a origem explícita quando a pergunta foge do escopo', () => {
    expect(runFinancialTool('Transfira USD 100', snapshot)).toMatchObject({
      source: snapshot.source, currency: 'USD', error: true, tool: 'unsupported_question',
    });
  });
});
