import mysql from 'mysql2/promise';
import { config } from './config.js';

const { ssl, ...db } = config.db;

export const pool = mysql.createPool({
  ...db,
  ssl: ssl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 60_000,
  enableKeepAlive: true,
});
