import { z } from 'zod';
import type { Snapshot } from './types';
const plaidAccount = z.object({ account_id: z.string(), name: z.string(), mask: z.string().nullable(), type: z.string(), balances: z.object({ current: z.number().nullable(), available: z.number().nullable(), iso_currency_code: z.string().nullable(), unofficial_currency_code: z.string().nullable().optional() }) });
const accountsResponse = z.object({ accounts: z.array(plaidAccount) });
const transactionsResponse = z.object({ total_transactions: z.number(), transactions: z.array(z.object({ transaction_id: z.string(), account_id: z.string(), name: z.string(), date: z.string(), amount: z.number(), iso_currency_code: z.string().nullable(), unofficial_currency_code: z.string().nullable().optional(), pending: z.boolean(), personal_finance_category: z.object({ primary: z.string() }).nullable().optional() })) });
export function assertSandboxOwner(userId: string, allowedUserId: string | undefined) {
  if (!allowedUserId || userId !== allowedUserId) throw new Error('Acesso negado: esta consulta exige o usuário autorizado para o Sandbox.');
}
export type PlaidCredentials = { clientId: string; secret: string; accessToken: string };
export async function plaidRead(path: '/accounts/balance/get' | '/transactions/get', credentials: PlaidCredentials, options: Record<string, unknown> = {}, fetcher: typeof fetch = fetch): Promise<unknown> {
  if (!['/accounts/balance/get', '/transactions/get'].includes(path)) throw new Error('Operação não permitida.');
  const response = await fetcher(`https://sandbox.plaid.com${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: credentials.clientId, secret: credentials.secret, access_token: credentials.accessToken, ...options }), redirect: 'manual', signal: AbortSignal.timeout(15000) });
  if (!response.ok) {
    // Never expose raw bodies, access tokens, request IDs or provider-supplied messages.
    const payload = await response.json().catch(() => null);
    const code = z.object({ error_code: z.string().regex(/^[A-Z_]{1,80}$/) }).safeParse(payload);
    throw new Error(`Plaid Sandbox: HTTP ${response.status}${code.success ? ` · ${code.data.error_code}` : ''}. Consulta não concluída.`);
  }
  return response.json();
}
export async function readSandbox(credentials: PlaidCredentials, period: { start: string; end: string }, fetcher: typeof fetch = fetch): Promise<Snapshot> {
  const accounts = accountsResponse.parse(await plaidRead('/accounts/balance/get', credentials, {}, fetcher));
  const transactions: z.infer<typeof transactionsResponse>['transactions'] = [];
  let total = 0;
  do {
    const page = transactionsResponse.parse(await plaidRead('/transactions/get', credentials, { start_date: period.start, end_date: period.end, options: { count: 500, offset: transactions.length } }, fetcher));
    total = page.total_transactions;
    transactions.push(...page.transactions);
    if (page.transactions.length === 0) break;
  } while (transactions.length < total && transactions.length < 2000);
  return {
    source: 'Plaid Sandbox', period, fetchedAt: new Date().toISOString(), partial: transactions.length < total,
    warnings: transactions.length < total ? ['Consulta parcial: limite de 2.000 movimentações; totais limitados aos dados retornados.'] : [],
    accounts: accounts.accounts.map(a => ({ id: a.account_id, name: a.name, mask: a.mask, type: a.type, balance: a.balances.current, available: a.balances.available, currency: a.balances.iso_currency_code ?? a.balances.unofficial_currency_code ?? null })),
    transactions: transactions.map(t => ({ id: t.transaction_id, accountId: t.account_id, name: t.name, date: t.date, amount: t.amount, currency: t.iso_currency_code ?? t.unofficial_currency_code ?? null, category: t.personal_finance_category?.primary ?? 'Não categorizado', pending: t.pending })),
  };
}
