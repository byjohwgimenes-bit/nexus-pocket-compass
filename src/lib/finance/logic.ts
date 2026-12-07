import type { Snapshot, ToolResult, Transaction } from './types';
export function money(value: number | null, currency: string | null): string {
  if (value === null) return 'Indisponível';
  if (!currency) return `${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (moeda não informada)`;
  try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(value); }
  catch { return `${value.toFixed(2)} ${currency}`; }
}
export function shortDate(date: string) { const parts = date.split('-'); return `${parts[2]}/${parts[1]}`; }
export function periodLabel(snapshot: Snapshot) { return `${shortDate(snapshot.period.start)}/${snapshot.period.start.slice(0, 4)} a ${shortDate(snapshot.period.end)}/${snapshot.period.end.slice(0, 4)}`; }
export function totals(snapshot: Snapshot, currency: string) {
  const tx = snapshot.transactions.filter(t => t.currency === currency && !t.pending);
  return { balance: snapshot.accounts.filter(a => a.currency === currency).reduce((s, a) => s + (a.balance ?? 0), 0), income: tx.filter(t => t.amount < 0).reduce((s, t) => s - t.amount, 0), expense: tx.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0) };
}
export function filterTransactions(transactions: Transaction[], search: string, direction: string, account: string, start: string, end: string) {
  return transactions.filter(t => (!search || `${t.name} ${t.category}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))) && (direction === 'all' || (direction === 'in' ? t.amount < 0 : t.amount > 0)) && (account === 'all' || t.accountId === account) && (!start || t.date >= start) && (!end || t.date <= end));
}
// Bounded, deterministic tool dispatcher: no generated financial facts.
export function runFinancialTool(question: string, snapshot: Snapshot | null): ToolResult {
  const base = { source: snapshot?.source ?? 'Plaid Sandbox', period: snapshot ? periodLabel(snapshot) : 'Não consultado', currency: snapshot ? [...new Set([...snapshot.accounts.map(a => a.currency), ...snapshot.transactions.map(t => t.currency)].filter(Boolean))].join(', ') || 'Não informada' : 'Não informada' };
  if (!snapshot) return { ...base, tool: 'connection_status', text: 'Não conectado. Nenhum dado financeiro foi consultado. Configure e teste o Plaid Sandbox em Integrações.', error: true };
  const q = question.toLocaleLowerCase('pt-BR');
  if (/saldo|contas|disponível|dinheiro/.test(q)) return { ...base, tool: 'get_account_balances', text: snapshot.accounts.map(a => `${a.name}: ${money(a.balance, a.currency)}${a.available === null ? ' · disponível não informado' : ''}`).join('\n') || 'Nenhuma conta retornada pela fonte.', error: false };
  if (/gast|despes|categoria|saída/.test(q)) {
    const currencies = [...new Set(snapshot.transactions.map(t => t.currency))];
    return { ...base, tool: 'get_expense_summary', text: currencies.map(c => {
      const tx = snapshot.transactions.filter(t => t.currency === c && t.amount > 0 && !t.pending);
      const groups = new Map<string, number>(); tx.forEach(t => groups.set(t.category, (groups.get(t.category) ?? 0) + t.amount));
      return `Saídas confirmadas: ${money(tx.reduce((s, t) => s + t.amount, 0), c)}.\n${[...groups].sort((a,b) => b[1]-a[1]).map(([name,value]) => `${name}: ${money(value,c)}`).join('\n')}`;
    }).join('\n\n') + (snapshot.partial ? '\nAtenção: resultado parcial; não representa todas as despesas do período.' : '') + '\nValores pendentes não incluídos.', error: false };
  }
  if (/transa|extrato|movimenta|entrada|recebi/.test(q)) return { ...base, tool: 'list_transactions', text: snapshot.transactions.slice(0, 8).map(t => `${shortDate(t.date)} · ${t.name}: ${t.amount < 0 ? 'entrada' : 'saída'} ${money(Math.abs(t.amount), t.currency)}${t.pending ? ' · pendente' : ''}`).join('\n') || 'Nenhuma movimentação retornada no período.', error: false };
  return { ...base, tool: 'unsupported_question', text: 'Não tenho uma ferramenta para responder a essa pergunta. Posso consultar saldos, despesas por categoria e movimentações do período. Não faço previsões, transferências ou recomendações de investimento.', error: true };
}
