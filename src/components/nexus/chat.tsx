import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Sparkles, ShieldCheck, LoaderCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { runFinancialTool } from '@/lib/finance/logic';
import { importedSource, type Snapshot, type ToolResult } from '@/lib/finance/types';
type Message = { id: number; question: string; result: ToolResult };
export function FinancialChat({ snapshot, loading }: { snapshot: Snapshot | null; loading: boolean }) {
  const imported = snapshot?.source === importedSource;
  const questions = ['Qual é o saldo das minhas contas?', 'Onde concentrei meus gastos?', 'Quais são as últimas transações?'];
  if (imported) questions.push('Quais padrões de gastos aparecem?');
  const [input,setInput]=useState(''); const [messages,setMessages]=useState<Message[]>([]); const [thinking,setThinking]=useState(false); const content=useRef<HTMLDivElement>(null); const timer=useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(()=>{ setMessages([]);setThinking(false);if(timer.current)clearTimeout(timer.current); },[snapshot]);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  useEffect(()=>{ if(content.current) content.current.scrollTop=content.current.scrollHeight; },[messages,thinking]);
  const ask=(question:string)=>{if(!question.trim()||thinking||loading)return;setInput('');setThinking(true);timer.current=setTimeout(()=>{setMessages(previous=>[...previous,{id:Date.now(),question,result:runFinancialTool(question,snapshot)}]);setThinking(false);},450);};
  return <section className="panel assistant-panel" aria-label="Assistente financeiro"><div className="assistant-header"><div className="assistant-heading"><div className="ai-icon"><Sparkles/></div><div><h2>Nexus AI</h2><p><i/>{snapshot?.source === 'Demonstração' ? 'Assistente · demonstração' : snapshot ? snapshot.source : 'Sem dados conectados'}</p></div></div>{messages.length?<Button variant="ghost" size="icon" title="Limpar conversa" aria-label="Limpar conversa" onClick={()=>setMessages([])}><Trash2/></Button>:<span className="ai-badge">ASSISTENTE</span>}</div>
    <div className="chat-content" ref={content} aria-live="polite" aria-busy={thinking || loading}>{!messages.length && <div className="chat-welcome"><div className="chat-welcome-icon"><Sparkles/></div><h3>Vamos falar sobre<br/>seu dinheiro?</h3><p>{snapshot?.source==='Demonstração'?'Explore suas finanças com dados fictícios. O que você quer descobrir hoje?':'Consulte saldos e movimentações a partir dos dados retornados pela fonte.'}</p><div className="quick-label">COMECE COM UMA PERGUNTA</div><div className="quick-questions">{questions.map(q=><Button key={q} variant="ghost" className="quick-question" onClick={()=>ask(q)} disabled={thinking||loading}>{q}<ArrowUpRight/></Button>)}</div></div>}
      {messages.map(m=><div key={m.id}><div className="chat-message user">{m.question}</div><div className={`chat-message assistant ${m.result.error?'error':''}`}><div className="message-label"><Sparkles/>NEXUS AI{m.result.error?' · CONSULTA NÃO CONCLUÍDA':''}</div>{m.result.text}<div className="message-source">Fonte: {m.result.source} · Moeda: {m.result.currency}<br/>Período: {m.result.period}<br/>Ferramenta: {m.result.tool}{snapshot?.source==='Demonstração'?<><br/>Dados fictícios · não é Plaid Sandbox.</>:null}</div></div></div>)}{thinking && <div className="chat-message text-muted-foreground flex items-center gap-2"><LoaderCircle className="spin size-3"/>Consultando ferramenta…</div>}
    </div><form className="chat-composer" onSubmit={e=>{e.preventDefault();ask(input);}}><div className="composer-field"><input aria-label="Pergunta financeira" placeholder="Pergunte sobre suas finanças…" maxLength={500} value={input} onChange={e=>setInput(e.target.value)} disabled={thinking||loading}/><Button size="icon" className="send-button" type="submit" title="Enviar pergunta" aria-label="Enviar pergunta" disabled={!input.trim()||thinking||loading}><ArrowUp/></Button></div><div className="chat-disclaimer"><ShieldCheck/>Regras determinísticas · sem modelo generativo · somente leitura.</div></form>
  </section>;
}
