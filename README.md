# Lar do Seu Doca – Provas de Conceito (PoC 01 e PoC 02)

Projeto de Extensão · Engenharia de Software I · UNIVALI · Time **Cobol**
André Gustavo Secco Netto · Kayk Aparecido de Paula Caputo · Luciano Mayer · Mateus Benvenutti · Steve Thomas Lino Pagno

Artefatos das duas Provas de Conceito definidas na Seção 6.3 (Quadro 8) do relatório técnico e descritas no Capítulo 7.

| PoC | Caso de uso | Tela (Next.js) | Endpoint (Express) |
|---|---|---|---|
| 01 – Entrada com lote, validade e ordenação FEFO | UC01 – Registrar Entrada de Insumo | `/entradas/nova` | `POST /api/entradas` · `GET /api/itens/:id/lotes` |
| 02 – Saída com indicação FEFO, autorização e ressuprimento | UC02 – Registrar Saída de Insumo | `/saidas/nova` | `POST /api/saidas` |

## Stack

- **TypeScript** sobre **Node.js 20+**
- **web/** – Next.js 14 (App Router) + React
- **api/** – Express, em camadas: `controllers → services → domain ← repositories`
- **MySQL 8** em contêiner Docker + **Prisma ORM** (migrações em `api/prisma/migrations`)
- **Jest** + ts-jest (testes unitários) e **Supertest** (testes de integração da API)
- ESLint + Prettier

## Como executar

Pré-requisitos: Node.js 20 ou superior, Docker Desktop (ou um MySQL 8 local) e Git.

```bash
# 1. Subir o MySQL
docker compose up -d

# 2. Instalar dependências, criar as tabelas e popular dados de demonstração
npm run setup

# 3. Em dois terminais:
npm run dev:api     # API em http://localhost:3333
npm run dev:web     # Telas em http://localhost:3000
```

Sem Docker? Use um MySQL 8 local e ajuste `DATABASE_URL` em `api/.env` (copie de `api/.env.example`).

Para voltar ao estado inicial dos dados a qualquer momento: `npm --prefix api run db:seed`.

## Testes

```bash
npm test                  # 10 testes unitários (TU01–TU10, Quadro 9) – não precisam de banco
npm run test:integracao   # 10 testes de integração com o MySQL – critérios de aceite do Quadro 8
```

| Arquivo | O que verifica |
|---|---|
| `api/src/tests/fefo.test.ts` | TU01–TU04: ordenação FEFO, lotes vencidos/sem saldo, lote prioritário |
| `api/src/tests/regras.test.ts` | TU05–TU10: lote/validade obrigatórios, documento de origem, setor autorizado, estoque mínimo |
| `api/src/tests/integracao/poc01-entrada.int.test.ts` | PoC 01: rejeita medicamento sem lote, grava lote + movimentação na mesma transação, consulta FEFO em < 2 s |
| `api/src/tests/integracao/poc02-saida.int.test.ts` | PoC 02: sugere lote FEFO, Cozinha não retira medicamento, lote vencido bloqueado, justificativa de divergência, saldo nunca negativo, alerta de ressuprimento |

## Roteiro de demonstração (defesa)

Dados iniciais: Dipirona com um lote **vencido**, um que vence em ~20 dias e outro em ~120 dias; Dieta enteral com saldo 14 e mínimo 10; setores Enfermagem, Cozinha e Higiene e Limpeza.

**PoC 01 – Nova Entrada**
1. Item *Dipirona*, documento `NF 1234`, quantidade 10, **sem lote/validade** → rejeitado com **RN10**.
2. Preencha lote e validade → entrada registrada; a tabela mostra os lotes em ordem FEFO (o vencido não aparece).
3. Item *Fralda* sem documento → rejeitado com **RN04**.

**PoC 02 – Nova Saída**
1. Setor *Cozinha* + item *Dipirona* → aviso e bloqueio pela **RN20** (403).
2. Setor *Enfermagem* + *Dipirona* → o sistema já marca o lote **1º FEFO**.
3. Escolha outro lote → aparece o alerta de divergência; sem justificativa a API recusa (**RN18**); com justificativa registra.
4. Quantidade maior que o saldo → recusado (**RN12**), nada é gravado (transação desfeita).
5. Setor *Cozinha* + *Dieta enteral*, quantidade 4 → saldo chega a 10 = mínimo → **alerta de ressuprimento (RN17)**.
6. Tela **Estoque** → saldos, lotes (inclusive o vencido), alertas e movimentações com justificativa.

## Estrutura

```
lar-do-seu-doca/
├── docker-compose.yml            # MySQL 8 para desenvolvimento e testes
├── web/                          # Next.js – camada de apresentação
│   ├── app/entradas/nova/page.tsx   # tela "Nova Entrada" (PoC 01)
│   ├── app/saidas/nova/page.tsx     # tela "Nova Saída" (PoC 02)
│   ├── app/estoque/page.tsx         # consulta de saldo, lotes, alertas e movimentações
│   └── components/TabelaLotes.tsx
└── api/                          # Node.js + Express – regras de negócio
    ├── prisma/schema.prisma         # modelo de dados (MySQL)
    ├── prisma/migrations/           # migração inicial
    ├── prisma/seed.ts               # dados de demonstração
    └── src/
        ├── domain/                  # regras puras: fefo.ts, regras.ts
        ├── services/                # EntradaService (UC01), SaidaService (UC02), AlertaService
        ├── repositories/            # interfaces (DIP) + implementação Prisma
        ├── controllers/             # rotas HTTP
        └── tests/                   # Jest (unitários) e integracao/ (Supertest)
```

## Regras de negócio cobertas

| Regra | Onde |
|---|---|
| RN04 – entrada vinculada ao documento da origem | `domain/regras.ts › validarEntrada` |
| RN05 – origem: compra direta, subvenção ou doação | `services/EntradaService.ts` |
| RN10 – lote e validade obrigatórios para medicamentos e perecíveis | `domain/regras.ts › validarEntrada` |
| RN12 – quantidade positiva; saldo nunca negativo | `validarEntrada`, `LoteRepository.baixarSaldo` (UPDATE condicional) |
| RN13 – ordenação FEFO | `domain/fefo.ts › ordenarFEFO` |
| RN16 – lote vencido não pode ser dispensado | `domain/fefo.ts › estaVencido`, `SaidaService` |
| RN17 – alerta de ressuprimento | `domain/regras.ts › atingiuEstoqueMinimo`, `AlertaService` |
| RN18 – indicação do lote prioritário e justificativa de divergência | `domain/fefo.ts › lotePrioritario`, `SaidaService` |
| RN20 – setor autorizado por tipo de insumo | `domain/regras.ts › podeRetirar`, `SaidaService` |
| RNF03 – movimentações em transação | `repositories/prisma/cliente.ts › transacaoPrisma` |
| RNF04 – log de movimentações | tabela `Movimentacao` (somente inserção) |
| RNF05 – resposta em menos de 2 s | teste de integração da consulta FEFO |

Fora do escopo (Quadro 8): emissão de etiqueta, upload real da nota fiscal (simulado pelo número do documento), autenticação completa (usuário fixo `1` ou cabeçalho `x-usuario-id`), notificações por e-mail e relatórios de prestação de contas.
