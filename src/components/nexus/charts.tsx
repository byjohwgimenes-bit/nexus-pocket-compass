import type { Snapshot } from '@/lib/finance/types';
import { money } from '@/lib/finance/logic';
export function FlowChart({ snapshot, currency }: { snapshot: Snapshot; currency: string }) {
  const start = Date.parse(snapshot.period.start); const end = Date.parse(snapshot.period.end);
  const step = Math.max(1, Math.ceil((end - start) / 86400000 / 7));
  const days = Array.from({ length: Math.min(7, Math.floor((end-start)/86400000)+1) }, (_,i) => {
    const date = new Date(start + i*step*86400000).toISOString().slice(0,10);
    const until = new Date(start + (i+1)*step*86400000).toISOString().slice(0,10);
    const tx = snapshot.transactions.filter(t => t.currency === currency && !t.pending && t.date >= date && t.date < until);
    return { date, income: tx.reduce((s,t) => s + (t.amount < 0 ? -t.amount : 0),0), expense: tx.reduce((s,t) => s + (t.amount > 0 ? t.amount : 0),0) };
  });
  const max = Math.max(1, ...days.flatMap(d => [d.income,d.expense]));
  return <div className="flow-chart"><svg viewBox="0 0 350 170" role="img" aria-label={`Entradas e saídas confirmadas em ${currency}, no período consultado`}>
    {[0,1,2,3].map(i => <g key={i}><line x1="37" y1={15+i*40} x2="345" y2={15+i*40} className="chart-gridline"/><text x="29" y={18+i*40} textAnchor="end" className="chart-label">{Math.round(max*(3-i)/3).toLocaleString('pt-BR', { notation:'compact' })}</text></g>)}
    {days.map((d,i) => { const x=48+i*(290/days.length); return <g key={d.date}><rect x={x} y={135-d.income/max*120} width="11" height={d.income/max*120} rx="3" className="chart-income"><title>{d.date}: entradas {money(d.income,currency)}</title></rect><rect x={x+14} y={135-d.expense/max*120} width="11" height={d.expense/max*120} rx="3" className="chart-expense"><title>{d.date}: saídas {money(d.expense,currency)}</title></rect><text x={x+12} y="158" textAnchor="middle" className="chart-label">{d.date.slice(8)} {new Date(`${d.date}T12:00:00Z`).toLocaleDateString('pt-BR', {month:'short',timeZone:'UTC'}).replace('.','')}</text></g>; })}
  </svg></div>;
}
export function ExpenseChart({ snapshot, currency }: { snapshot: Snapshot; currency: string }) {
  const groups = new Map<string,number>(); snapshot.transactions.filter(t => t.currency===currency && t.amount>0 && !t.pending).forEach(t => groups.set(t.category,(groups.get(t.category)??0)+t.amount));
  const sorted = [...groups].sort((a,b) => b[1]-a[1]);
  const top = sorted.slice(0,4); if(sorted.length>4) top.push(['Outros', sorted.slice(4).reduce((s,a)=>s+a[1],0)]);
  const total = top.reduce((s,a) => s+a[1],0); let offset=0;
  return <div className="donut-section"><div className="donut-wrap"><svg viewBox="0 0 120 120" role="img" aria-label={`Despesas confirmadas por categoria: ${money(total,currency)}`}><circle cx="60" cy="60" r="48" fill="none" strokeWidth="12" className="donut-track"/>{top.map(([name, amount],i)=>{const length=total?amount/total*301.59:0; const previous=offset;offset+=length;return <circle key={name} cx="60" cy="60" r="48" fill="none" strokeWidth="12" className={`donut-color-${i}`} strokeDasharray={`${Math.max(0,length-3)} ${301.59-Math.max(0,length-3)}`} strokeDashoffset={-previous} transform="rotate(-90 60 60)"><title>{name}: {money(amount,currency)}</title></circle>;})}</svg><div className="donut-value"><span>Total de saídas</span><strong>{money(total,currency)}</strong></div></div><div className="category-list">{top.map(([name,amount],i)=><div className="category-row" key={name}><span><i className={`donut-key-${i}`}/>{name}</span><strong>{total?Math.round(amount/total*100):0}%</strong></div>)}{!top.length && <p className="text-xs text-muted-foreground">Nenhuma despesa confirmada.</p>}</div></div>;
}
