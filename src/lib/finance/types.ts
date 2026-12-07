import { z } from 'zod';
export const accountSchema = z.object({ id: z.string(), name: z.string(), mask: z.string().nullable(), type: z.string(), balance: z.number().nullable(), available: z.number().nullable(), currency: z.string().nullable() });
export const transactionSchema = z.object({ id: z.string(), accountId: z.string(), name: z.string(), date: z.string(), amount: z.number(), currency: z.string().nullable(), category: z.string(), pending: z.boolean() });
export const snapshotSchema = z.object({ source: z.enum(['Demonstração', 'Plaid Sandbox']), period: z.object({ start: z.string(), end: z.string() }), accounts: z.array(accountSchema), transactions: z.array(transactionSchema), partial: z.boolean(), fetchedAt: z.string(), warnings: z.array(z.string()) });
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Account = z.infer<typeof accountSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type Mode = 'demo' | 'sandbox';
export type ToolResult = { tool: string; text: string; source: string; period: string; currency: string; error: boolean };
