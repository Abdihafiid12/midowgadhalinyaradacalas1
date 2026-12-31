import express from 'express';
import { fileURLToPath } from 'node:url';
import connect from './config/db.js';
import { createApp } from './app.js';

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('Set MONGO_URI and JWT_SECRET in .env');
const app = createApp();
app.use(express.static(fileURLToPath(new URL('../Frontend/dist', import.meta.url))));
await connect();
app.listen(process.env.PORT || 5000, () => console.log('API ready'));
