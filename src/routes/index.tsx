import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { LayoutDashboard, Sparkles, Wallet, ArrowLeftRight, CreditCard, Network, Settings2, ChevronRight, ChevronDown, CalendarDays, ShieldCheck, GraduationCap, UserRound, Menu, X, ArrowUpRight, ArrowDownLeft, Eye, EyeOff, FlaskConical, RefreshCw, CircleHelp, LockKeyhole, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FinancialChat } from '@/components/nexus/chat';
import { FlowChart, ExpenseChart } from '@/components/nexus/charts';
import { Transactions } from '@/components/nexus/transactions';
import { BankCard, CardsPage } from '@/components/nexus/bank-card';
import { Integrations } from '@/components/nexus/integrations';
import { supabase } from '@/integrations/supabase/client';
import { demoSnapshot } from '@/lib/finance/demo';
import { importedSnapshot } from '@/lib/finance/imported';
import { accountGroup, accountGroupLabels, filterTransactions, money, periodLabel, totals } from '@/lib/finance/logic';
import { getIntegrationStatus, querySandbox } from '@/lib/finance/finance.functions';
import { importedSource, type Mode, type Snapshot } from '@/lib/finance/types';
const unavailableIntegrations = { plaidConfigured: false, mcpConfigured: false };
const integrationOptions = queryOptions({ queryKey: ['integration-status'], queryFn: ()=>getIntegrationStatus(), staleTime: 30000 });
export const Route = createFileRoute('/')({
  head: ()=>({meta:[{title:'Nexus Bank AI | Seu assistente financeiro educacional'},{name:'description',content:'Explore contas, saldos e movimentações com o Nexus Bank AI. Banco fictício educacional, demonstração identificada e consultas somente leitura ao Plaid Sandbox.'},{property:'og:title',content:'Nexus Bank AI — Finanças com clareza'},{property:'og:description',content:'Assistente financeiro educacional em português, com fontes explícitas, demonstração separada e consultas seguras.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component: NexusApp,
});
const navigation=[{id:'dashboard',label:'Visão geral',Icon:LayoutDashboard},{id:'chat',label:'Assistente AI',Icon:Sparkles},{id:'accounts',label:'Minhas contas',Icon:Wallet},{id:'transactions',label:'Extrato',Icon:ArrowLeftRight},{id:'cards',label:'Cartões',Icon:CreditCard},{id:'integrations',label:'Integrações',Icon:Network}] as const;
type View=typeof navigation[number]['id'];
function NexusLogo(){return <svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M5 27V8l9-4 17 23-9 5L5 10m26-2v19L22 32 5 9l9-5 17 22" stroke="currentColor" strokeWidth="3.3" strokeLinejoin="round"/></svg>;}
function modePeriod(mode: Mode) {
  if (mode === 'imported') return importedSnapshot.period;
  if (mode === 'demo') return demoSnapshot.period;
  return { start: new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10), end: new Date().toISOString().slice(0, 10) };
}
function NexusApp(){
  const {data:status=unavailableIntegrations}=useQuery(integrationOptions);const query=useServerFn(querySandbox);
  const [view,setView]=useState<View>('dashboard');const [mode,setMode]=useState<Mode>('imported');const [liveSnapshot,setLiveSnapshot]=useState<Snapshot|null>(null);const [loading,setLoading]=useState(false);const [error,setError]=useState('');const [hidden,setHidden]=useState(false);const [mobileOpen,setMobileOpen]=useState(false);
  const [currency,setCurrency]=useState('USD');const [search,setSearch]=useState('');const [direction,setDirection]=useState('all');const [account,setAccount]=useState('all');const [start,setStart]=useState(importedSnapshot.period.start);const [end,setEnd]=useState(importedSnapshot.period.end);const [periodOpen,setPeriodOpen]=useState(false);
  const requestId = useRef(0);
  const [onlineChatVersion, setOnlineChatVersion] = useState(0);
  const snapshot=mode==='imported'?importedSnapshot:mode==='demo'?demoSnapshot:liveSnapshot;const currencies=snapshot?[...new Set([...snapshot.accounts.map(a=>a.currency),...snapshot.transactions.map(t=>t.currency)].filter((c):c is string=>Boolean(c)))]:[];const activeCurrency=currencies.includes(currency)?currency:(currencies[0]??'BRL');
  const metrics=snapshot?totals(snapshot,activeCurrency):null;const title=navigation.find(n=>n.id===view)?.label??'Visão geral';
  const navigate=(next:View)=>{setView(next);setMobileOpen(false);};
  const switchMode=(next:Mode)=>{
    requestId.current += 1;
    const period = modePeriod(next);
    setMode(next);setError('');setLoading(false);setLiveSnapshot(null);setAccount('all');setSearch('');setDirection('all');setStart(period.start);setEnd(period.end);
  };
  const clearOnlineSession = () => {
    if (mode !== 'sandbox') return;
    // Reset the view and invalidate in-flight requests before the session changes.
    switchMode('sandbox');
    setCurrency('USD');
    setOnlineChatVersion(version => version + 1);
  };
  const clearOnlineSessionOnAuthChange = useEffectEvent(clearOnlineSession);
  useEffect(() => {
    if (mode !== 'sandbox' || !status.plaidConfigured) return;
    let previousUserId: string | undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const userId = session?.user.id;
      if (event === 'SIGNED_OUT' || (previousUserId && previousUserId !== userId)) {
        clearOnlineSessionOnAuthChange();
      }
      previousUserId = userId;
    });
    return () => data.subscription.unsubscribe();
  }, [mode, status.plaidConfigured]);
  useEffect(()=>{if(!mobileOpen)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setMobileOpen(false);};document.addEventListener('keydown',close);return ()=>document.removeEventListener('keydown',close);},[mobileOpen]);
  const testSandbox=async()=>{
    const period = mode === 'sandbox' ? {start,end} : modePeriod('sandbox');
    if (mode !== 'sandbox') switchMode('sandbox');
    const id = ++requestId.current;
    setLiveSnapshot(null);setError('');setLoading(true);
    try {
      const result=await query({data:period});
      if (requestId.current !== id) return;
      if(result.ok){setLiveSnapshot(result.snapshot);setCurrency(result.snapshot.accounts[0]?.currency??'USD');}
      else setError(result.error);
    } catch {
      if (requestId.current === id) setError('Consulta não concluída. Use o acesso de teste autorizado em Integrações e verifique o período selecionado.');
    } finally {
      if (requestId.current === id) setLoading(false);
    }
  };
  const imported = mode === 'imported';
  const stats = metrics ? [
    ...(imported ? [
      {label:'Ativos bancários',value:metrics.assets,Icon:Wallet,detail:'Contas de depósito',color:''},
      {label:'Investimentos',value:metrics.investments,Icon:Wallet,detail:'Saldos de investimento',color:''},
      {label:'Dívidas',value:metrics.debts,Icon:CreditCard,detail:'Cartões e empréstimos',color:''},
      {label:'Limites de crédito',value:metrics.creditLimit,Icon:CreditCard,detail:'Limites informados',color:''},
    ] : []),
    {label:mode==='demo'?'Soma de saldos':'Patrimônio líquido',value:metrics.balance,Icon:Wallet,detail:`${snapshot?.accounts.length} contas · ${activeCurrency}`,color:''},
    {label:imported?'Entradas ou estornos':'Entradas no período',value:metrics.income,Icon:ArrowDownLeft,detail:'Movimentações confirmadas',color:'text-success'},
    {label:'Saídas no período',value:metrics.expense,Icon:ArrowUpRight,detail:'Sem valores pendentes',color:''},
  ] : [];
  const visibleTransactions=snapshot?filterTransactions(snapshot.transactions,search,direction,account,start,end):[];
  return <div className="nexus-shell"><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 bg-primary text-primary-foreground p-3">Pular para o conteúdo</a><aside className={`sidebar ${mobileOpen?'open':''}`} aria-label="Menu principal"><div className="brand"><NexusLogo/><span className="brand-text">nexus</span><span className="brand-ai">AI</span></div><div className="nav-label">Seu espaço financeiro</div><nav className="nav-items">{navigation.map(({id,label,Icon})=><Button variant="ghost" className="nav-item" key={id} data-active={view===id} onClick={()=>navigate(id)} aria-current={view===id?'page':undefined} title={label}><Icon/><span>{label}</span>{id==='chat'&&<span className="nav-new">AI</span>}</Button>)}</nav><div className="sidebar-bottom"><Button variant="ghost" className="nav-item" onClick={()=>navigate('integrations')} title="Configurações"><Settings2/><span>Configurações</span></Button><div className="education-box"><strong><GraduationCap className="size-4 text-primary"/>Aprendizado, não um banco.</strong><p>Projeto educacional para o desafio DIO. Todas as operações são apenas de consulta.</p></div><div className="profile"><div className="avatar"><UserRound className="size-4"/></div><div><strong>Explorador Nexus</strong><span>Ambiente educacional</span></div></div></div></aside>
    <div className="min-w-0"><header className="topbar"><div className="breadcrumb"><Button variant="ghost" size="icon" className="mobile-menu" aria-label={mobileOpen?'Fechar menu':'Abrir menu'} aria-expanded={mobileOpen} onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</Button><span>Nexus Bank</span><ChevronRight className="size-3"/><strong>{title}</strong></div><div className="top-actions"><span className="status-pill"><i className={`status-dot ${liveSnapshot&&mode==='sandbox'?'success':''}`}/>{liveSnapshot&&mode==='sandbox'?'Sandbox consultado':imported?'Importação de 07/12/2026':'Plaid não conectado'}</span><Button variant="ghost" size="icon" aria-label="Ajuda e documentação" title="Ajuda e documentação" onClick={()=>navigate('integrations')}><CircleHelp className="text-muted-foreground"/></Button><div className="avatar top-avatar" title="Perfil educacional">EX</div></div></header>
    <main id="main" className="main-content"><div className="page-title"><div><h1>{title}</h1><p>{view==='dashboard'?'Tudo sobre suas finanças. Um olhar mais inteligente.':view==='chat'?'Suas perguntas, respostas com origem.':view==='integrations'?'Conexões transparentes. Seus dados protegidos.':view==='accounts'?'Saldos por conta, sem perder a origem.':view==='transactions'?'Cada movimentação, no seu contexto.':'Uma experiência fictícia, apenas informativa.'}</p></div><div className="page-tools"><Button variant="outline" className="period-button" onClick={()=>setPeriodOpen(!periodOpen)} aria-expanded={periodOpen}><CalendarDays/>{snapshot?periodLabel(snapshot):'Selecionar período'}<ChevronDown/></Button><Button variant="outline" size="icon" aria-label={hidden?'Mostrar valores':'Ocultar valores'} title={hidden?'Mostrar valores':'Ocultar valores'} onClick={()=>setHidden(!hidden)}>{hidden?<EyeOff/>:<Eye/>}</Button></div></div>
    {periodOpen&&<div className="panel filter-bar mb-5"><div className="filter-field"><label htmlFor="period-start">Início da consulta</label><input id="period-start" type="date" value={mode==='sandbox'?start:snapshot?.period.start} onChange={e=>setStart(e.target.value)} disabled={mode!=='sandbox'}/></div><div className="filter-field"><label htmlFor="period-end">Fim da consulta</label><input id="period-end" type="date" value={mode==='sandbox'?end:snapshot?.period.end} onChange={e=>setEnd(e.target.value)} disabled={mode!=='sandbox'}/></div>{mode==='sandbox'?<Button onClick={()=>void testSandbox()} disabled={loading||!status.plaidConfigured}>{loading?<LoaderCircle className="spin"/>:<RefreshCw/>}Consultar</Button>:<span className="text-xs text-muted-foreground">Período fixo dos dados fictícios</span>}</div>}
    <div className="demo-banner flex-wrap"><FlaskConical/><span className="flex-1"><strong>{imported?importedSource:mode==='demo'?'Modo demonstração':'Plaid Sandbox — Consulta online'}</strong>{imported?' · Amostra fictícia estática, importada em 07/12/2026. Sem conexão em tempo real.':mode==='demo'?' · Dados fictícios, separados do Sandbox.':' · Consulta autorizada, somente leitura.'}</span><label className="ml-auto whitespace-nowrap"><span className="sr-only">Fonte dos dados</span><select className="currency-select" value={mode} onChange={e=>switchMode(e.target.value as Mode)}><option value="imported">Dados importados</option><option value="demo">Demonstração</option><option value="sandbox">Consulta online</option></select></label></div>
    {error&&<div role="alert" className="error-alert">{error}<Button variant="ghost" className="ml-3" onClick={()=>navigate('integrations')}>Ver integrações<ArrowUpRight/></Button></div>}{snapshot?.warnings.filter(w=>mode!=='demo').map(w=><div className="error-alert" role="status" key={w}>{w}</div>)}
    {view==='integrations'?<Integrations status={status} tested={Boolean(liveSnapshot)} loading={loading} onLogout={clearOnlineSession} onTest={()=>void testSandbox()} onDemo={()=>{switchMode('demo');navigate('dashboard');}}/>:view==='chat'?<div className="chat-page"><FinancialChat key={onlineChatVersion} snapshot={snapshot} loading={loading}/></div>:view==='cards'?<CardsPage demo={mode==='demo'}/>:!snapshot?<section className="panel empty-state" aria-busy={loading}>{loading?<LoaderCircle className="spin"/>:<LockKeyhole/>}<h2>{loading?'Consultando Plaid Sandbox…':'Nenhuma conta conectada'}</h2><p>{loading?'Buscando saldos e movimentações com segurança.':'Seus saldos e movimentações só aparecem após uma consulta bem-sucedida. A demonstração usa dados fictícios, nunca dados de bancos reais.'}</p><Button onClick={()=>navigate('integrations')}><Network/>Configurar integrações</Button><Button variant="outline" className="ml-3" onClick={()=>switchMode('demo')}><FlaskConical/>Ver demonstração</Button></section>:view==='accounts'?<><div className="account-grid">{snapshot.accounts.map(a=><section className="panel account-card" key={a.id}><div className="ai-icon"><Wallet/></div><h2>{a.name}</h2><div className="account-mask">{a.mask?`Final ${a.mask}`:'Número não informado'} · {imported?accountGroupLabels[accountGroup(a.type)]:a.type}</div><div className="account-balance">{hidden?'••••••':money(a.balance,a.currency)}</div><p>{imported&&accountGroup(a.type)==='debts'?'Saldo devedor':'Saldo retornado pela fonte'} · {a.currency??'Moeda não informada'}</p><div className="account-details"><span>{imported&&accountGroup(a.type)==='debts'?'Crédito disponível informado':'Disponível'}</span><strong>{hidden?'••••':money(a.available,a.currency)}</strong></div>{imported&&a.limit!=null&&<div className="account-details"><span>Limite de crédito</span><strong>{hidden?'••••':money(a.limit,a.currency)}</strong></div>}<div className="account-details"><span>{snapshot.source}</span><span>Somente leitura</span></div></section>)}</div>{!snapshot.accounts.length&&<div className="empty-state">Nenhuma conta retornada pela fonte.</div>}</>:view==='transactions'?<section className="panel"><div className="filter-bar"><div className="filter-field search"><label htmlFor="transaction-search">Buscar movimentação</label><input id="transaction-search" placeholder="Nome ou categoria…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="filter-field"><label htmlFor="transaction-direction">Tipo</label><select id="transaction-direction" value={direction} onChange={e=>setDirection(e.target.value)}><option value="all">Todas</option><option value="in">{imported?'Entradas ou estornos':'Entradas'}</option><option value="out">Saídas</option></select></div><div className="filter-field"><label htmlFor="transaction-account">Conta</label><select id="transaction-account" value={account} onChange={e=>setAccount(e.target.value)}><option value="all">Todas as contas</option>{snapshot.accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div><div className="filter-field"><label htmlFor="filter-start">De</label><input id="filter-start" type="date" value={start} onChange={e=>setStart(e.target.value)}/></div><div className="filter-field"><label htmlFor="filter-end">Até</label><input id="filter-end" type="date" value={end} onChange={e=>setEnd(e.target.value)}/></div></div>{hidden?<div className="empty-state">Valores ocultos. Use o botão Mostrar valores para visualizar o extrato.</div>:<Transactions transactions={visibleTransactions} full/>}<div className="table-footer">{visibleTransactions.length} movimentações · {snapshot.source} · Moeda original de cada lançamento{start>end?' · Período inválido: início posterior ao fim.':''}</div></section>:<div className="dashboard-grid"><div className="dashboard-left"><div className={`stats-grid ${imported?'import-stats-grid':''}`}>{stats.map(s=><section className="stat-card" key={s.label}><div className="stat-label">{s.label}<s.Icon className={s.color}/></div><div className="stat-value">{hidden?'••••••':money(s.value,activeCurrency)}</div><div className={`stat-detail ${s.color}`}><span>{s.detail}</span></div></section>)}</div>{currencies.length>1&&<label className="text-xs text-muted-foreground flex items-center gap-2">Moeda dos totais<select className="currency-select" value={activeCurrency} onChange={e=>setCurrency(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>}{snapshot.accounts.some(a=>a.balance===null)&&<p className="text-xs text-warning">Soma parcial: contas sem saldo informado não são somadas.</p>}
    <div className="charts-grid"><section className="panel"><div className="panel-header"><div><h2>Fluxo de caixa</h2><p>Movimentações confirmadas · {activeCurrency}</p></div><div className="chart-legend"><span><i className="legend-key income"/>{imported?'Entradas ou estornos':'Entradas'}</span><span><i className="legend-key"/>Saídas</span></div></div>{hidden?<div className="empty-state">Valores ocultos</div>:<FlowChart snapshot={snapshot} currency={activeCurrency}/>}</section><section className="panel"><div className="panel-header"><div><h2>Onde você gastou</h2><p>{imported?'Despesas de consumo por categoria':'Despesas por categoria'}</p></div><ArrowUpRight className="size-3 text-muted-foreground"/></div>{hidden?<div className="empty-state">Valores ocultos</div>:<ExpenseChart snapshot={snapshot} currency={activeCurrency}/>}</section></div>
    <section className="panel"><div className="panel-header"><h2>Últimas movimentações</h2><Button variant="ghost" className="panel-link" onClick={()=>navigate('transactions')}>Ver extrato<ArrowUpRight/></Button></div>{hidden?<div className="empty-state">Valores ocultos</div>:<Transactions transactions={snapshot.transactions.slice(0,5)}/>}<div className="table-footer">{snapshot.source} · {periodLabel(snapshot)} · Moedas originais</div></section></div><div className="dashboard-right"><FinancialChat key={onlineChatVersion} snapshot={snapshot} loading={loading}/><BankCard demo={mode==='demo'}/></div></div>}
    <footer className="main-footer"><span><ShieldCheck/>Nexus Bank AI · Projeto educacional DIO</span><span><LockKeyhole/>Sem transações reais. Sem credenciais bancárias.</span></footer></main></div>
  </div>;
}
