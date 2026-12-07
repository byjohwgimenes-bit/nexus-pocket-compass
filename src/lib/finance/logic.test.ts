import { describe, expect, it } from 'vitest';
import { demoSnapshot } from './demo';
import { filterTransactions, runFinancialTool, totals } from './logic';
describe('Integridade financeira educacional', () => {
  it('identifica fixtures como demonstração, nunca Sandbox', () => {
    expect(runFinancialTool('Qual é o saldo?', demoSnapshot).source).toBe('Demonstração');
    expect(totals(demoSnapshot, 'BRL').balance).toBeCloseTo(24990.80);
  });
  it('não inventa valores quando não conectado', () => {
    const result = runFinancialTool('Qual é o saldo?', null);
    expect(result.error).toBe(true);
    expect(result.tool).toBe('connection_status');
    expect(result.period).toBe('Não consultado');
  });
  it('preserva moedas sem somar moedas diferentes', () => {
    const mixed = {...demoSnapshot, accounts:[...demoSnapshot.accounts,{id:'usd',name:'USD',mask:null,type:'Corrente',balance:100,available:100,currency:'USD'}]};
    expect(totals(mixed, 'BRL').balance).toBeCloseTo(24990.80);
    expect(totals(mixed, 'USD').balance).toBe(100);
  });
  it('exclui pendências das despesas confirmadas', () => {
    expect(totals(demoSnapshot, 'BRL').expense).toBeCloseTo(2398.75);
    expect(totals(demoSnapshot, 'BRL').income).toBe(6500);
  });
  it('filtra extrato por categoria, tipo, conta e período', () => {
    const result = filterTransactions(demoSnapshot.transactions,'alimentação','out','demo-checking','2026-12-07','2026-12-07');
    expect(result.map(t=>t.id)).toEqual(['d2']);
  });
  it('não realiza transferências nem gera respostas sem ferramenta', () => {
    expect(runFinancialTool('Transfira cem reais',demoSnapshot).tool).toBe('unsupported_question');
    expect(runFinancialTool('Qual investimento vai subir?',demoSnapshot).error).toBe(true);
  });
});
