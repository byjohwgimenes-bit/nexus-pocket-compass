# Nexus Bank AI

**Assistente financeiro educacional · Desafio final da DIO**

![React 19](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-20232a)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-runtime-f4d5ae?logo=bun&logoColor=black)
![Vitest](https://img.shields.io/badge/Vitest-testes-638135?logo=vitest&logoColor=white)
![Plaid Sandbox](https://img.shields.io/badge/Plaid-Sandbox-20232a)
![MCP](https://img.shields.io/badge/MCP-integrações-333333)

O **Nexus Bank AI** é um assistente financeiro inteligente para consultar contas, saldos, transações e padrões financeiros em uma interface moderna. A entrega usa dados fictícios e foi desenvolvida por **John Vanny Gimenes** para o desafio final da DIO. [Repositório no GitHub](https://github.com/byjohwgimenes-bit/nexus-pocket-compass) · **[Acessar aplicativo publicado](https://nexus-pocket-compass.lovable.app)**

[Dados e resultados](#origem-e-tratamento-dos-dados) · [Modos do aplicativo](#desenvolvimento-e-funcionalidades) · [Execução local](#execução-local) · [Testes](#testes-e-validação) · [Evidências](#evidências-do-projeto)

## Objetivo e cenário

O projeto centraliza informações financeiras em um dashboard e oferece uma interface conversacional em português brasileiro. A proposta é facilitar perguntas como “Qual é o meu patrimônio líquido?”, “Quais foram as entradas ou estornos?” e “Quais padrões aparecem nos gastos?”. O painel apresenta a fonte e o período da amostra, e as respostas do assistente também identificam a ferramenta e a moeda.

## Tecnologias utilizadas

| Tecnologia | Papel no projeto |
| --- | --- |
| Lovable | Desenvolvimento inicial da interface e infraestrutura Lovable Cloud, com autenticação via Supabase. |
| OpenAI Codex | Apoio ao aprimoramento do código, à validação e aos experimentos MCP pela CLI. |
| Model Context Protocol (MCP) | Conexões exploratórias no Codex CLI e cliente de diagnóstico remoto no aplicativo. |
| Pluggy | Exploração do conceito de Item, contas e transações pelo MCP. |
| Plaid Sandbox | Fonte fictícia da amostra importada e serviço de consulta online de leitura. |
| React e TypeScript | Componentes da interface e tipagem dos dados e das regras financeiras. |
| Tailwind CSS | Estilos e layout responsivo. |
| TanStack | Start e Router para a aplicação, rotas e funções de servidor. |
| Vite | Servidor de desenvolvimento e build. |
| Node.js 24 e Bun | Ambiente usado na validação e gerenciador de dependências e scripts. |
| Vitest | Testes automatizados das regras financeiras, dados importados e interface. |
| Git e GitHub | Controle de versão e hospedagem do código-fonte. |

## Configuração do MCP Pluggy

A conexão remota foi configurada no Codex CLI:

```sh
codex mcp add pluggy --url https://mcp.pluggy.ai/mcp
codex mcp list
```

A sessão disponibilizou **37 ferramentas**. A consulta explorou o conceito de **Item**, que representa uma conexão com uma instituição financeira. Um Item pode reunir várias contas, e as transações estão associadas às contas correspondentes. [Documentação da Pluggy](https://docs.pluggy.ai/docs/items)

## Configuração do MCP Plaid

No macOS, o `uv` pode ser instalado com Homebrew. O executável `uvx` inicia o `mcp-server-plaid` como processo local, com comunicação por **STDIO**. [Guia de instalação do uv](https://docs.astral.sh/uv/getting-started/installation/) · [Servidor Sandbox da Plaid](https://github.com/plaid/ai-coding-toolkit/tree/main/sandbox)

```sh
brew install uv
uv --version
```

Para resolver um problema de compatibilidade, foi necessário fixar **`plaid-python==29.0.0`**. O exemplo abaixo usa apenas placeholders e se destina à configuração local do Codex, fora do repositório. [Documentação de MCP no Codex](https://developers.openai.com/codex/mcp)

```toml
[mcp_servers.plaid]
command = "uvx"
args = [
  "--with", "plaid-python==29.0.0",
  "mcp-server-plaid",
  "--client-id", "<PLAID_SANDBOX_CLIENT_ID>",
  "--secret", "<PLAID_SANDBOX_SECRET>",
]
```

A conexão disponibilizou **quatro ferramentas**, mas a ferramenta de geração do token Sandbox retornou **`Bad Request`**. A criação do Item e toda a extração da amostra foram realizadas diretamente pela **API oficial da Plaid Sandbox**.

## Origem e tratamento dos dados

A amostra contém dados fictícios da Plaid Sandbox, extraídos em **07/12/2026**. As transações abrangem **08/09/2026 a 07/12/2026**. Os identificadores originais foram substituídos por identificadores locais, preservando o vínculo entre contas e transações. As credenciais ficaram fora dos arquivos exportados.

| Endpoint usado na extração | Finalidade |
| --- | --- |
| `/sandbox/public_token/create` | Criar um Item de teste e obter o token público inicial. |
| `/item/public_token/exchange` | Trocar o token público pelo token de acesso do Item. |
| `/item/get` | Consultar os metadados do Item. |
| `/accounts/get` | Listar as contas vinculadas ao Item. |
| `/accounts/balance/get` | Consultar os saldos das contas. |
| `/transactions/sync` | Obter as transações por sincronização com cursor. |

Referências oficiais da Plaid para [Sandbox](https://plaid.com/docs/api/sandbox/), [Items](https://plaid.com/docs/api/items/), [contas](https://plaid.com/docs/api/accounts/) e [transações](https://plaid.com/docs/api/products/transactions/).

| Arquivo | Conteúdo |
| --- | --- |
| [accounts.json](src/lib/finance/data/accounts.json) | ID local, nome, tipo e subtipo das contas, saldo atual, saldo disponível, limite e moeda quando informados. |
| [transactions.json](src/lib/finance/data/transactions.json) | ID local, referência à conta, data, descrição, valor com sinal, moeda, categoria e indicação de pendência. |

O adaptador [imported.ts](src/lib/finance/imported.ts) traduz as categorias, classifica as movimentações por natureza e ordena o extrato da data mais recente para a mais antiga. A base mantém a moeda original, **USD**.

## Resultados financeiros

| Indicador | Resultado |
| --- | ---: |
| Contas | 14 |
| Transações | 50 |
| Quantidade de saídas | 44 |
| Quantidade de entradas ou estornos | 6 |
| Total de saídas | USD 33.464,71 |
| Total de entradas ou estornos | USD 1.512,66 |
| Ativos bancários | USD 62.589,00 |
| Investimentos | USD 23.952,74 |
| Dívidas | USD 163.705,89 |
| Limites de crédito | USD 73.148,00 |
| **Patrimônio líquido** | **USD -77.164,15** |

Na convenção de transações da Plaid, `amount > 0` indica saída, e `amount < 0` indica entrada ou estorno. A tabela mostra o total de entradas ou estornos em valor absoluto, sem presumir que todo crédito seja renda. Os totais do fluxo usam movimentações confirmadas. [Referência da Plaid sobre valores de transações](https://plaid.com/docs/api/products/transactions/#transactions-sync-response-added-amount)

O patrimônio líquido soma os saldos de ativos bancários e investimentos e subtrai as dívidas, que incluem saldos de cartões e empréstimos. Limites de crédito são apresentados à parte e ficam fora desse cálculo. No gráfico de despesas de consumo, pagamentos de dívidas e transferências também ficam separados.

## Análise dos padrões financeiros

| Padrão | Transações | Total | Principais achados na amostra |
| --- | ---: | ---: | --- |
| Alimentação e restaurantes | 11 | USD 1.565,32 | Três lançamentos de USD 500,00 no KFC concentram USD 1.500,00. Os demais são quatro lançamentos de USD 12,00 no McDonald’s e quatro de USD 4,33 no Starbucks. |
| Pagamentos recorrentes de dívidas | 6 | USD 6.310,50 | De setembro a novembro, a amostra repete dois pagamentos por mês, um automático de USD 2.078,50 e um de cartão de USD 25,00. |
| Transporte e mobilidade | 9 | USD 1.535,19 | Três lançamentos de USD 500,00 na Madison Bicycle Shop somam USD 1.500,00. Seis corridas da Uber completam o grupo com USD 35,19. |

## Desenvolvimento e funcionalidades

A primeira versão foi desenvolvida no **Lovable**. O projeto foi aprimorado com **Codex** para análise e edição do código e com **GitHub** para controle de versão e colaboração. O direcionamento dos prompts pode ser resumido em três frentes:

1. Criar um dashboard financeiro responsivo em português brasileiro, com visão geral, contas, extrato e assistente.
2. Explorar Pluggy e Plaid via MCP e incorporar a amostra fictícia extraída da API, preservando origem, moeda e período.
3. Separar as fontes de dados, calcular os indicadores e padrões com regras verificáveis e proteger as consultas externas no servidor.

As principais alterações incluem a importação dos JSON, a seleção da fonte de dados, a separação de ativos, investimentos, dívidas e crédito, os gráficos de fluxo de caixa e consumo, o extrato com filtros por texto, tipo, conta e datas, e as respostas do assistente com metadados da consulta.

| Modo | Comportamento |
| --- | --- |
| **Plaid Sandbox — Dados importados** | Modo padrão. Usa a amostra estática do repositório e permite consultar contas, saldos, movimentações, despesas e os três padrões documentados. |
| **Demonstração** | Usa dados fictícios próprios, separados da amostra Plaid, com período de 01 a 07/12/2026. Inclui cartão ilustrativo. |
| **Consulta online autenticada** | Implementa consultas de leitura à Plaid Sandbox pelo servidor. Exige sessão válida e usuário autorizado. A validação ponta a ponta permanece pendente. |

O assistente usa **regras determinísticas**, sem um modelo generativo integrado. Ele identifica intenções conhecidas, calcula ou lista resultados da fonte ativa e sinaliza perguntas sem suporte. A análise dos três padrões está disponível no modo importado.

O adaptador online do aplicativo consulta `/accounts/balance/get` e `/transactions/get` para períodos de até 93 dias. O diagnóstico MCP do aplicativo usa Streamable HTTP para inicializar a sessão e listar ferramentas. O mapeamento de ferramentas financeiras MCP para o assistente está pendente.

## Execução local

Tenha **Git**, **Node.js 24** e **Bun** disponíveis no terminal.

```sh
git clone https://github.com/byjohwgimenes-bit/nexus-pocket-compass.git
cd nexus-pocket-compass
bun install
bun run dev
```

Abra o endereço local exibido pelo Vite. Os modos importado e demonstração usam os dados locais e dispensam credenciais Plaid ou configuração MCP.

```sh
node node_modules/vitest/vitest.mjs run --maxWorkers=2
bunx --no-install tsc --noEmit
bun run build
```

Use o [`.env.example`](.env.example) como referência para criar o arquivo `.env` local. O [`.gitignore`](.gitignore) protege o `.env` contra inclusão acidental no Git.

Para configurar a consulta online, use o ambiente de autenticação Supabase do projeto e configure os segredos `PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ACCESS_TOKEN` e `PLAID_ALLOWED_USER_ID` no servidor pelo Lovable. O token deve corresponder a um Item do Sandbox e o ID deve ser o da conta de teste autorizada. Com a sessão dessa conta, use **Testar e consultar Sandbox** em **Integrações**.

## Testes e validação

| Verificação | Resultado |
| --- | --- |
| Vitest | **29 testes aprovados**, incluindo regressões de logout e configuração pública de produção. |
| TypeScript | Verificação concluída com `tsc --noEmit`. |
| Build de produção | Concluído em ambiente isolado, sem `.env` nem variáveis Supabase, Plaid ou MCP; a rota `/` retornou HTTP 200 e renderizou o dashboard. |
| Dashboard | Validação manual reportada para o modo importado, inclusive após a republicação no Lovable. |
| Assistente financeiro | Validação manual reportada para consultas de saldos, transações e padrões financeiros. |
| Consulta online autenticada | Validação ponta a ponta pendente. |

## Evidências do projeto

As conexões MCP documentam a configuração e a exploração das ferramentas no Codex CLI. A amostra financeira foi extraída diretamente pela API oficial da Plaid Sandbox. As tabelas de contas, saldos e transações e a análise financeira foram produzidas posteriormente a partir dos arquivos JSON locais exportados dessa amostra.

<details>
<summary>1. Conexão MCP Pluggy</summary>

Registro da conexão do servidor MCP remoto da Pluggy no Codex CLI e da disponibilidade de suas ferramentas.

![Conexão do MCP Pluggy no Codex CLI](evidencias/01-mcp-pluggy-conectado.png)

</details>

<details>
<summary>2. Consulta à documentação oficial da Pluggy</summary>

**Prompt de consulta.** Solicitação enviada ao Codex para investigar o conceito de Item e sua relação com os demais recursos da Pluggy.

![Prompt sobre a documentação da Pluggy](evidencias/02-01-prompt-pluggy.png)

**Conceito de Item.** Explicação do Item como uma conexão com uma instituição financeira.

![Definição de Item na Pluggy](evidencias/02-02-conceito-item.png)

**Relação entre recursos.** Explicação de como um Item reúne contas e de como as transações se vinculam às contas correspondentes.

![Relação entre Item, contas e transações na Pluggy](evidencias/02-03-relacao-recursos.png)

**Criação de um Item.** Descrição do fluxo de criação segundo a documentação oficial da Pluggy.

![Fluxo documentado de criação de um Item na Pluggy](evidencias/02-04-criacao-item.png)

**Fontes e ferramentas.** Referências oficiais consultadas e ferramentas MCP relacionadas à investigação.

![Fontes oficiais da Pluggy e ferramentas MCP](evidencias/02-05-fontes-ferramentas-mcp.png)

</details>

<details>
<summary>3. Conexão MCP Plaid</summary>

Registro da conexão do servidor MCP Plaid no Codex CLI e das ferramentas disponibilizadas na sessão.

![Conexão do MCP Plaid no Codex CLI](evidencias/03-mcp-plaid-conectado.png)

</details>

<details>
<summary>4. Criação e verificação do Item pela API Plaid Sandbox</summary>

Registro da criação do Item de teste e da verificação de seus metadados por chamadas diretas à API oficial da Plaid Sandbox.

![Criação e verificação do Item pela API Plaid Sandbox](evidencias/04-item-plaid-sandbox.png)

</details>

<details>
<summary>5. Contas e saldos</summary>

Tabela gerada a partir do arquivo local `accounts.json`, com as contas da amostra e os saldos em USD.

![Tabela de contas e saldos gerada a partir do JSON local](evidencias/05-contas-e-saldos.png)

</details>

<details>
<summary>6. Transações bancárias</summary>

Tabela gerada a partir do arquivo local `transactions.json`, com as movimentações do período documentado.

![Tabela de transações bancárias gerada a partir do JSON local](evidencias/06-transacoes-bancarias.png)

</details>

<details>
<summary>7. Análise financeira</summary>

Análise da amostra importada que identifica padrões de alimentação, pagamentos recorrentes de dívidas e transporte.

![Análise dos padrões financeiros da amostra importada](evidencias/07-analise-financeira.png)

</details>

<details>
<summary>8. Dashboard Nexus Bank AI</summary>

Visão geral do aplicativo no modo Plaid Sandbox com dados importados, incluindo os indicadores financeiros da amostra.

![Dashboard Nexus Bank AI no modo de dados importados](evidencias/08-nexus-bank-ai-dashboard.png)

</details>

<details>
<summary>9. Assistente financeiro Nexus AI</summary>

Registro da interface conversacional do aplicativo em uma consulta sobre a amostra financeira.

![Interface do assistente financeiro Nexus AI](evidencias/09-nexus-bank-ai-chat.png)

</details>

<details>
<summary>10. Testes automatizados</summary>

Registro de uma execução anterior da suíte de testes com Vitest. A validação final reportada alcançou 29 testes aprovados.

![Resultado da execução dos testes automatizados no Vitest](evidencias/10-testes-automatizados.png)

</details>

## Segurança e privacidade

- A configuração pública de produção em `src/integrations/supabase/public-config.json` contém somente a URL HTTPS e a chave publicável do Supabase. O `.env` permanece ignorado.
- O logout limpa os dados financeiros online e invalida respostas pendentes da sessão anterior. Os modos locais permanecem disponíveis mesmo quando a integração online está indisponível.

- A base é fictícia. Os JSON mantêm identificadores locais e excluem credenciais e tokens.
- A consulta online exige autenticação e correspondência exata com `PLAID_ALLOWED_USER_ID`. As credenciais e o token da Plaid permanecem no servidor.
- O aplicativo consulta dados em modo somente leitura. Se uma chamada falhar, a interface sinaliza o erro e preserva a distinção entre a consulta online e as fontes fictícias locais.
- Armazene segredos no gerenciador de Secrets. Mantenha credenciais e tokens fora do Git, de arquivos exportados e de capturas compartilhadas.

## Melhorias futuras

- Integrar um modelo generativo para interpretar perguntas, mantendo os cálculos financeiros determinísticos.
- Evoluir a consulta financeira online para atualização em tempo real, após validar o fluxo autenticado.
- Resolver a falha de geração do token Sandbox pelo MCP Plaid.
- Adicionar planejamento financeiro personalizado e alertas.
- Permitir a exportação de relatórios.
- Ampliar o suporte a múltiplas moedas com regras explícitas para conversão e consolidação.

## Publicação e autoria

| Campo | Informação |
| --- | --- |
| Aplicativo oficial | [https://nexus-pocket-compass.lovable.app](https://nexus-pocket-compass.lovable.app) — publicado no Lovable, com acesso confirmado pelo autor. |
| Autor | John Vanny Gimenes |
| Contexto | Projeto educacional desenvolvido para o desafio final da DIO. |
| Código-fonte | [Nexus Bank AI no GitHub](https://github.com/byjohwgimenes-bit/nexus-pocket-compass) |
