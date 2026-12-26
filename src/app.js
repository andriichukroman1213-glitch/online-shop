import express from 'express';
import helmet from 'helmet';
import { pagesRouter } from './routes/pages.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';
import { imagesRouter } from './routes/images.js';
import { checkoutRouter } from './routes/checkout.js';
import { productsRouter } from './routes/products.js';
import { notFound, errorHandler } from './middleware/errors.js';

export const app = express();

app.set('view engine', 'ejs');
app.set('views', 'views');

app.use(helmet({
  contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'https:'] } },
}));
app.use(express.json({ limit: '100kb' }));
app.use(pagesRouter);
app.use(express.static('public'));

app.use('/images', imagesRouter);
app.use('/api/health', healthRouter);
app.use('/api/products', productsRouter);
app.use('/api/checkout', checkoutRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);

app.use(notFound);
app.use(errorHandler);
