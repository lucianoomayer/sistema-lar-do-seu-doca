// Cliente Prisma (MySQL via driver adapter) + controle de transacao com AsyncLocalStorage:
// dentro de transacao.executar(), todos os repositorios usam o mesmo cliente transacional.
import 'dotenv/config';
import { AsyncLocalStorage } from 'node:async_hooks';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { Prisma, PrismaClient } from '@prisma/client';
import { Transacao } from '../interfaces';

export function criarPrismaClient(): PrismaClient {
  const url = new URL(
    process.env.DATABASE_URL ?? 'mysql://root:root@localhost:3306/lar_do_seu_doca',
  );
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 5,
    allowPublicKeyRetrieval: true, // necessario para o MySQL 8 (caching_sha2_password)
  });
  return new PrismaClient({ adapter });
}

export const prisma = criarPrismaClient();
const contexto = new AsyncLocalStorage<Prisma.TransactionClient>();

export function db(): Prisma.TransactionClient {
  return contexto.getStore() ?? prisma;
}

export const transacaoPrisma: Transacao = {
  executar<T>(fn: () => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => contexto.run(tx, fn));
  },
};
