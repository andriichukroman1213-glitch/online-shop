import { Router } from 'express';
import { pool } from '../db.js';

export const imagesRouter = Router();

imagesRouter.get('/:id', async (req, res) => {
  const [[image]] = await pool.query('SELECT mime, data FROM images WHERE id = ?', [req.params.id]);
  if (!image) return res.status(404).end();
  res.set('Cache-Control', 'public, max-age=31536000, immutable').type(image.mime).send(image.data);
});
