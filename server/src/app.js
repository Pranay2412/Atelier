import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { originGuard } from './middleware/originGuard.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));
app.use(originGuard);

app.get('/api/health', (_request, response) => {
  response.status(200).json({ success: true, status: 'ok' });
});

app.use('/api', apiRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
