import { readFileSync } from 'node:fs';
import express from 'express';
import mysql from 'mysql2/promise';

const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SERVER_PUBLIC_KEY_FILE, PORT } = process.env;
if (!DB_USER || !DB_NAME) {
  console.error('Configure DB_USER e DB_NAME no arquivo .env da API.');
  process.exit(1);
}

const serverPublicKey = DB_SERVER_PUBLIC_KEY_FILE
  ? readFileSync(DB_SERVER_PUBLIC_KEY_FILE, 'utf8')
  : undefined;

const pool = mysql.createPool({
  host: DB_HOST || '127.0.0.1',
  port: Number(DB_PORT || 3306),
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  serverPublicKey,
  connectTimeout: 3000,
});

const app = express();
app.disable('x-powered-by');

app.get('/api/health', async (_request, response) => {
  try {
    await pool.query('SELECT 1');
    response.json({ status: 'ok', database: 'online' });
  } catch {
    response.status(503).json({ status: 'unavailable', database: 'offline' });
  }
});

const port = Number(PORT || 3000);
app.listen(port, '127.0.0.1', () => {
  console.log(`API disponível em http://127.0.0.1:${port}/api/health`);
});
