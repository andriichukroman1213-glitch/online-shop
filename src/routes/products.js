import { Router } from 'express';
import { pool } from '../db.js';

export const productsRouter = Router();

productsRouter.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, name, description, price_cents, currency, stock, image_url
       FROM products WHERE is_active = TRUE ORDER BY id`
  );
  res.json(rows);
});
