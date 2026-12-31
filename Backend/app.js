import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import { errorHandler } from './middleware/index.js';

export function createApp() {
  const app = express();
  app.use(helmet(), cors({ origin: process.env.CLIENT_URL }), express.json({ limit: '3mb' }));
  app.set('trust proxy', 1);
  app.use('/api', routes);
  app.use(errorHandler);
  return app;
}
