import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import connect from './config/db.js';
import routes from './routes/index.js';
import { errorHandler } from './middleware/index.js';

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('Set MONGO_URI and JWT_SECRET in .env');
const app = express();
app.use(helmet(), cors({ origin: process.env.CLIENT_URL }), express.json({ limit: '3mb' }));
app.set('trust proxy', 1);
app.use('/api', routes);
app.use(express.static(fileURLToPath(new URL('../Frontend/dist', import.meta.url))));
app.use(errorHandler);
await connect();
app.listen(process.env.PORT || 5000, () => console.log('API ready'));
