import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { config } from '../src/config.js';

const { ssl, database, ...db } = config.db;

const connection = await mysql.createConnection({
  ...db,
  ssl: ssl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  multipleStatements: true,
});

try {
  const name = mysql.escapeId(database);
  await connection.query(`CREATE DATABASE IF NOT EXISTS ${name}`);
  await connection.query(`USE ${name}`);

  const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
  await connection.query(schema);

  const [tables] = await connection.query('SHOW TABLES');
  console.log('Готово. Таблиці:', tables.map((row) => Object.values(row)[0]).join(', '));
} finally {
  await connection.end();
}
