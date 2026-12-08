import { importedSource, type Snapshot, type ToolResult, type Transaction } from './types';
export function money(value: number | null, currency: string | null): string {
  if (value === null) return 'Indisponível';
  if (!currency) return `${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (moeda não informada)`;
  try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(value); }
  catch { return `${value.toFixed(2)} ${currency}`; }
}
export function shortDate(date: string) { const parts = date.split('-'); return `${parts[2]}/${parts[1]}`; }
export function periodLabel(snapshot: Snapshot) { return `${shortDate(snapshot.period.start)}/${snapshot.period.start.slice(0, 4)} a ${shortDate(snapshot.period.end)}/${snapshot.period.end.slice(0, 4)}`; }
export function accountGroup(type: string) {
  if (type === 'credit' || type === 'loan') return 'debts';
  if (type === 'investment' || type === 'brokerage' || type === 'Investimento') return 'investments';
  if (['depository', 'Corrente', 'Poupança'].includes(type)) return 'assets';
  return 'other';
}

export const accountGroupLabels = {
  assets: 'Ativos bancários', investments: 'Investimentos', debts: 'Dívidas', other: 'Outras contas',
};

export function sumAmounts(transactions: Transaction[]) {
  return transactions.reduce((sum, t) => sum + Math.round(t.amount * 100), 0) / 100;
}

export function totals(snapshot: Snapshot, currency: string) {
  const tx = snapshot.transactions.filter(t => t.currency === currency && !t.pending && t.date >= snapshot.period.start && t.date <= snapshot.period.end);
  const accounts = snapshot.accounts.filter(a => a.currency === currency);
  const balances = { assets: 0, investments: 0, debts: 0 };
  for (const account of accounts) {
    const group = accountGroup(account.type);
    if (group !== 'other') balances[group] += account.balance ?? 0;
  }
  return {
    ...balances,
    balance: balances.assets + balances.investments - balances.debts,
    creditLimit: accounts.reduce((sum, a) => sum + (a.limit ?? 0), 0),
    income: -sumAmounts(tx.filter(t => t.amount < 0)),
    expense: sumAmounts(tx.filter(t => t.amount > 0)),
  };
}

export function flowBuckets(snapshot: Snapshot, currency: string) {
  const day = 86400000;
  const start = Date.parse(snapshot.period.start);
  const length = (Date.parse(snapshot.period.end) - start) / day + 1;
  const step = Math.ceil(length / 7);
  const dateAt = (offset: number) => new Date(start + offset * day).toISOString().slice(0, 10);
  return Array.from({ length: Math.ceil(length / step) }, (_, index) => {
    const date = dateAt(index * step);
    const end = dateAt(Math.min(length, (index + 1) * step) - 1);
    const tx = snapshot.transactions.filter(t => t.currency === currency && !t.pending && t.date >= date && t.date <= end);
    return { date, end, income: -sumAmounts(tx.filter(t => t.amount < 0)), expense: sumAmounts(tx.filter(t => t.amount > 0)) };
  });
}

export function expenseCategories(snapshot: Snapshot, currency: string) {
  const groups = new Map<string, Transaction[]>();
  for (const transaction of snapshot.transactions) {
    const { amount, pending, category, kind, date } = transaction;
    if (transaction.currency !== currency || pending || amount <= 0 || date < snapshot.period.start || date > snapshot.period.end) continue;
    if (snapshot.source === importedSource && kind !== 'consumption') continue;
    const group = groups.get(category) ?? [];
    group.push(transaction);
    groups.set(category, group);
  }
  return [...groups].map(([category, tx]) => [category, sumAmounts(tx)] as const).sort((a, b) => b[1] - a[1]);
}
export function filterTransactions(transactions: Transaction[], search: string, direction: string, account: string, start: string, end: string) {
  return transactions.filter(t => (!search || `${t.name} ${t.category}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))) && (direction === 'all' || (direction === 'in' ? t.amount < 0 : t.amount > 0)) && (account === 'all' || t.accountId === account) && (!start || t.date >= start) && (!end || t.date <= end));
}
const patternDefinitions = [
  { category: 'Alimentação', label: 'Alimentação e restaurantes', aliases: /aliment|restaurante|comida|kfc|starbucks|mcdonald/ },
  { category: 'Pagamentos de dívidas', label: 'Pagamentos recorrentes de dívidas', aliases: /pagamento|divida|emprestimo|fatura/ },
  { category: 'Transporte', label: 'Transporte e mobilidade', aliases: /transporte|mobilidade|uber|bicicleta/ },
];

function importedAnswer(question: string, snapshot: Snapshot): Pick<ToolResult, 'tool' | 'text' | 'error'> {
  const q = question.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const format = (value: number | null) => money(value, 'USD');
  const metrics = totals(snapshot, 'USD');
  const transactions = snapshot.transactions.filter(t => t.currency === 'USD' && !t.pending && t.date >= snapshot.period.start && t.date <= snapshot.period.end);
  const outflows = transactions.filter(t => t.amount > 0);
  const consumption = outflows.filter(t => t.kind === 'consumption');
  const result = (tool: string, text: string) => ({ tool, text, error: false });
  const unsupported = { tool: 'unsupported_question', text: 'Posso consultar os saldos da importação e resumir as movimentações, categorias, maiores despesas e padrões do período informado.', error: true };
  if (/\b(preveja|previsao|recomende|transfira|pague|compre|invista)\b/.test(q)) return unsupported;

  if (/saldo|patrimonio|limite|disponivel|investiment|contas/.test(q) && !/gasto|despesa|movimenta|transa|pagamento/.test(q)) {
    const lines = snapshot.accounts.filter(a => a.currency === 'USD').map(a =>
      `${a.name} · ${accountGroupLabels[accountGroup(a.type)]} · saldo ${format(a.balance)}${a.available == null ? '' : ` · disponível informado ${format(a.available)}`}${a.limit == null ? '' : ` · limite ${format(a.limit)}`}`);
    return result('get_account_balances', [
      `Ativos bancários ${format(metrics.assets)} · Investimentos ${format(metrics.investments)} · Dívidas ${format(metrics.debts)}.`,
      `Patrimônio líquido ${format(metrics.balance)} · Limites de crédito informados ${format(metrics.creditLimit)}.`, ...lines,
    ].join('\n'));
  }
  const requestedPatterns = patternDefinitions.filter(pattern => pattern.aliases.test(q));
  if (requestedPatterns.length || /padro|recorr/.test(q)) {
    const patterns = requestedPatterns.length ? requestedPatterns : patternDefinitions;
    return result('get_spending_patterns', patterns.map(({ category, label }) => {
      const matches = outflows.filter(t => t.category === category);
      const merchants = [...new Set(matches.map(t => t.name.startsWith('Uber ') ? 'Uber' : t.name))];
      const series = merchants.map(name => {
        const entries = matches.filter(t => t.name === name || (name === 'Uber' && t.name.startsWith('Uber ')));
        const months = new Set(entries.map(t => t.date.slice(0, 7))).size;
        return `${name} · ${entries.length} lançamentos em ${months} ${months === 1 ? 'mês' : 'meses'} · ${format(sumAmounts(entries))}`;
      });
      return [`${label} · ${matches.length} saídas, ${format(sumAmounts(matches))}.`, ...series].join('\n');
    }).join('\n\n'));
  }
  if (/maior|mais car/.test(q) && /despes|gast|compr/.test(q)) {
    const largest = [...consumption].sort((a, b) => b.amount - a.amount);
    const floor = largest[4]?.amount ?? 0;
    return result('get_largest_expenses', ['Maiores despesas de consumo (até cinco, incluindo empates).',
      ...largest.filter(t => t.amount >= floor).map(t => `${shortDate(t.date)} · ${t.name} · ${t.category} · ${format(t.amount)}`),
    ].join('\n'));
  }
  if (/gast|despes|categoria|saida|transferencia/.test(q)) {
    return result('get_expense_summary', [
      `Saídas confirmadas ${format(metrics.expense)}.`,
      `Consumo ${format(sumAmounts(consumption))} · Pagamentos de dívidas ${format(sumAmounts(outflows.filter(t => t.kind === 'debt_payment')))} · Transferências enviadas ${format(sumAmounts(outflows.filter(t => t.kind === 'transfer')))}.`,
      ...expenseCategories(snapshot, 'USD').map(([category, value]) => `${category} · ${format(value)}`),
    ].join('\n'));
  }
  if (/transa|extrato|movimenta|entrada|estorno|recebi/.test(q)) {
    const entriesOnly = /entrada|estorno|recebi/.test(q);
    const matches = entriesOnly ? transactions.filter(t => t.amount < 0) : transactions;
    return result('list_transactions', [
      `${transactions.length} movimentações · ${outflows.length} saídas de ${format(metrics.expense)} · ${transactions.filter(t => t.amount < 0).length} entradas ou estornos de ${format(metrics.income)}.`,
      'Lançamentos mais recentes da seleção',
      ...matches.slice(0, 8).map(t => `${shortDate(t.date)} · ${t.name} · ${t.category} · ${t.amount < 0 ? 'entrada ou estorno' : 'saída'} ${format(Math.abs(t.amount))}`),
    ].join('\n'));
  }
  return unsupported;
}

// Bounded, deterministic tool dispatcher: no generated financial facts.
export function runFinancialTool(question: string, snapshot: Snapshot | null): ToolResult {
  const base = { source: snapshot?.source ?? 'Plaid Sandbox', period: snapshot ? periodLabel(snapshot) : 'Não consultado', currency: snapshot ? [...new Set([...snapshot.accounts.map(a => a.currency), ...snapshot.transactions.map(t => t.currency)].filter(Boolean))].join(', ') || 'Não informada' : 'Não informada' };
  if (!snapshot) return { ...base, tool: 'connection_status', text: 'Não conectado. Nenhum dado financeiro foi consultado. Configure e teste o Plaid Sandbox em Integrações.', error: true };
  if (snapshot.source === importedSource) return { ...base, ...importedAnswer(question, snapshot) };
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
