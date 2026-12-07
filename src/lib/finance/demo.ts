import type { Snapshot } from './types';
// Fictional fixtures only. Never a Plaid fallback.
export const demoSnapshot: Snapshot = {
  source: 'Demonstração', period: { start: '2026-12-01', end: '2026-12-07' }, fetchedAt: '2026-12-07T12:00:00Z', partial: false,
  warnings: ['Dados fictícios para fins educacionais. Não representam uma conta bancária ou o Plaid Sandbox.'],
  accounts: [
    { id: 'demo-checking', name: 'Conta corrente Nexus', mask: '4829', type: 'Corrente', balance: 12450.80, available: 12450.80, currency: 'BRL' },
    { id: 'demo-savings', name: 'Reserva de emergência', mask: '9012', type: 'Poupança', balance: 8340, available: 8340, currency: 'BRL' },
    { id: 'demo-investment', name: 'Conta de investimentos', mask: '6651', type: 'Investimento', balance: 4200, available: null, currency: 'BRL' },
  ],
  transactions: [
    { id: 'd1', accountId: 'demo-checking', name: 'Spotify Premium', date: '2026-12-07', amount: 21.90, currency: 'BRL', category: 'Assinaturas', pending: false },
    { id: 'd2', accountId: 'demo-checking', name: 'Supermercado Pão de Açúcar', date: '2026-12-07', amount: 284.65, currency: 'BRL', category: 'Alimentação', pending: false },
    { id: 'd3', accountId: 'demo-checking', name: 'Salário · Empresa exemplo', date: '2026-12-05', amount: -6500, currency: 'BRL', category: 'Renda', pending: false },
    { id: 'd4', accountId: 'demo-checking', name: 'Uber', date: '2026-12-05', amount: 32.40, currency: 'BRL', category: 'Transporte', pending: false },
    { id: 'd5', accountId: 'demo-checking', name: 'Restaurante Vila', date: '2026-12-04', amount: 89.90, currency: 'BRL', category: 'Alimentação', pending: false },
    { id: 'd6', accountId: 'demo-checking', name: 'Aluguel', date: '2026-12-03', amount: 1850, currency: 'BRL', category: 'Moradia', pending: false },
    { id: 'd7', accountId: 'demo-checking', name: 'Amazon · Compra exemplo', date: '2026-12-02', amount: 149.90, currency: 'BRL', category: 'Compras', pending: true },
    { id: 'd8', accountId: 'demo-checking', name: 'Internet residencial', date: '2026-12-01', amount: 119.90, currency: 'BRL', category: 'Serviços', pending: false },
  ],
};
