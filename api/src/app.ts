import cors from 'cors';
import express from 'express';
import { consultasRouter } from './controllers/consultas';
import { entradasRouter } from './controllers/entradas';
import { tratarErros } from './controllers/erros';
import { saidasRouter } from './controllers/saidas';

export const app = express();

// WEB_ORIGIN aceita uma ou mais origens separadas por vírgula
app.use(cors({ origin: (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',').map((o) => o.trim()) }));
app.use(express.json());

app.get('/api/saude', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/entradas', entradasRouter);
app.use('/api/saidas', saidasRouter);
app.use('/api', consultasRouter);

app.use(tratarErros);
