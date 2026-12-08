import { act, fireEvent, render, screen } from "@testing-library/react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Route } from "@/routes/index";
import type { Snapshot } from "@/lib/finance/types";

const { querySandbox, signOut, authListeners, session, useIntegrationStatus } = vi.hoisted(() => ({
  querySandbox: vi.fn(),
  useIntegrationStatus: vi.fn(
    (): { data?: { plaidConfigured: boolean; mcpConfigured: boolean } } => ({
      data: { plaidConfigured: true, mcpConfigured: false },
    }),
  ),
  signOut: vi.fn(),
  authListeners: new Set<(event: AuthChangeEvent, session: Session | null) => void>(),
  session: { user: { id: "test-owner" } } as Session,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session } }),
      signOut,
      onAuthStateChange: (listener: (event: AuthChangeEvent, session: Session | null) => void) => {
        authListeners.add(listener);
        listener("INITIAL_SESSION", session);
        return { data: { subscription: { unsubscribe: () => authListeners.delete(listener) } } };
      },
    },
  },
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/finance/finance.functions", () => ({
  getIntegrationStatus: vi.fn(),
  querySandbox,
  probeMcp: vi.fn(),
}));
vi.mock("@tanstack/react-query", () => ({
  queryOptions: (options: unknown) => options,
  useQuery: useIntegrationStatus,
}));
vi.mock("@/components/nexus/charts", () => ({
  FlowChart: () => null,
  ExpenseChart: () => null,
}));

const snapshot: Snapshot = {
  source: "Plaid Sandbox",
  period: { start: "2026-01-01", end: "2026-01-31" },
  fetchedAt: "2026-01-31T00:00:00Z",
  partial: false,
  warnings: [],
  accounts: [
    {
      id: "online-account",
      name: "Conta da sessão anterior",
      mask: "1234",
      type: "depository",
      balance: 1234.56,
      available: 1000,
      currency: "USD",
    },
  ],
  transactions: [
    {
      id: "online-transaction",
      accountId: "online-account",
      name: "Compra da sessão anterior",
      date: "2026-01-15",
      amount: 50,
      currency: "USD",
      category: "FOOD_AND_DRINK",
      pending: false,
    },
  ],
};

function authEvent(event: AuthChangeEvent, activeSession: Session | null) {
  act(() => {
    for (const listener of authListeners) listener(event, activeSession);
  });
}

function navigate(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

async function startOnline() {
  const App = Route.options.component!;
  render(<App />);
  navigate("Integrações");
  const button = await screen.findByRole("button", { name: "Testar e consultar Sandbox" });
  await act(async () => {
    fireEvent.click(button);
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("Dados financeiros após o logout", () => {
  it("limpa o histórico do assistente, as contas e as transações ao receber SIGNED_OUT", async () => {
    querySandbox.mockResolvedValue({ ok: true, snapshot });
    await startOnline();
    await screen.findByText("Consulta verificada");
    navigate("Minhas contas");
    expect(screen.getByText("Conta da sessão anterior")).toBeVisible();
    expect(screen.getByText(/1[.,]234[.,]56/)).toBeVisible();
    navigate("Visão geral");
    expect(screen.getByText("Compra da sessão anterior")).toBeVisible();
    navigate("Assistente AI AI");
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "Qual é o saldo das minhas contas?" }));
    act(() => vi.advanceTimersByTime(450));
    expect(screen.getByRole("button", { name: "Limpar conversa" })).toBeVisible();

    fireEvent.change(screen.getByRole("textbox", { name: "Pergunta financeira" }), {
      target: { value: "Mostre as últimas transações" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar pergunta" }));
    authEvent("SIGNED_OUT", null);
    authEvent("SIGNED_IN", session);
    act(() => vi.advanceTimersByTime(450));

    expect(screen.queryByRole("button", { name: "Limpar conversa" })).not.toBeInTheDocument();
    expect(screen.queryByText("Mostre as últimas transações")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Pergunta financeira" })).toHaveValue("");
    navigate("Minhas contas");
    expect(screen.queryByText("Conta da sessão anterior")).not.toBeInTheDocument();
    navigate("Extrato");
    expect(screen.queryByText("Compra da sessão anterior")).not.toBeInTheDocument();
    expect(screen.getByText("Nenhuma conta conectada")).toBeVisible();
  });

  it.each(["clique em Sair", "evento de logout seguido de novo login"])(
    "descarta uma resposta pendente após %s",
    async (logout) => {
      let resolveQuery!: (result: { ok: true; snapshot: Snapshot }) => void;
      querySandbox.mockReturnValue(
        new Promise((resolve) => {
          resolveQuery = resolve;
        }),
      );
      await startOnline();
      if (logout === "clique em Sair") {
        navigate("Sair");
        expect(signOut).toHaveBeenCalledOnce();
      } else {
        authEvent("SIGNED_OUT", null);
        authEvent("SIGNED_IN", session);
      }

      await act(async () => resolveQuery({ ok: true, snapshot }));
      expect(screen.queryByText("Consulta verificada")).not.toBeInTheDocument();
      navigate("Visão geral");
      expect(screen.getByText("Nenhuma conta conectada")).toBeVisible();
    },
  );

  it.each(["Dados importados", "Demonstração"])("preserva o modo %s ao sair", async (mode) => {
    const App = Route.options.component!;
    render(<App />);
    const source = screen.getByLabelText("Fonte dos dados");
    const value = mode === "Dados importados" ? "imported" : "demo";
    fireEvent.change(source, { target: { value } });
    navigate("Integrações");
    fireEvent.click(await screen.findByRole("button", { name: "Sair" }));
    authEvent("SIGNED_OUT", null);
    expect(source).toHaveValue(value);
    navigate("Visão geral");
    expect(screen.getByText("Últimas movimentações")).toBeVisible();
    expect(querySandbox).not.toHaveBeenCalled();
  });
});

it("mantém os modos locais disponíveis quando o status da integração não é carregado", () => {
  useIntegrationStatus.mockReturnValue({});
  const App = Route.options.component!;
  render(<App />);
  expect(screen.getByText("Últimas movimentações")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Fonte dos dados"), { target: { value: "demo" } });
  expect(screen.getByLabelText("Fonte dos dados")).toHaveValue("demo");
  expect(screen.getByText("Últimas movimentações")).toBeVisible();
  expect(querySandbox).not.toHaveBeenCalled();
});
