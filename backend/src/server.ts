import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'crypto';
import authRoutes from './routes/authRoutes';
import projectRoutes from './routes/projectRoutes';
import sceneRoutes from './routes/sceneRoutes';
import elementRoutes from './routes/elementRoutes';
import breakdownRoutes from './routes/breakdownRoutes';
import indexCardRoutes from './routes/indexCardRoutes';
import noteRoutes from './routes/noteRoutes';
import synopsisRoutes from './routes/synopsisRoutes';
import productionTagRoutes from './routes/productionTagRoutes';
import projectVersionRoutes from './routes/projectVersionRoutes';
import beatBoardRoutes from './routes/beatBoardRoutes';
import storyboardRoutes from './routes/storyboardRoutes';
import revisionRoutes from './routes/revisionRoutes';
import { loadEnv } from './config/env';

dotenv.config();
const env = loadEnv();

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : env.corsOrigin,
  })
);
app.use(
  rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use(express.json());
app.use((req, res, next) => {
  const requestId = randomUUID();
  res.setHeader('x-request-id', requestId);
  next();
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running', env: env.nodeEnv });
});

app.get('/ready', (req, res) => {
  res.json({ status: 'ready' });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/:projectId/scenes', sceneRoutes);
app.use('/api/projects/:projectId/scenes/:sceneId/elements', elementRoutes);
app.use('/api/projects/:projectId/breakdowns', breakdownRoutes);
app.use('/api/projects/:projectId/index-cards', indexCardRoutes);
app.use('/api/projects/:projectId/notes', noteRoutes);
app.use('/api/projects/:projectId/synopsis', synopsisRoutes);
app.use('/api/projects/:projectId/production-tags', productionTagRoutes);
app.use('/api/projects/:projectId/versions', projectVersionRoutes);
app.use('/api/projects/:projectId/beat-board', beatBoardRoutes);
app.use('/api/projects/:projectId/storyboards', storyboardRoutes);
app.use('/api', revisionRoutes);

app.listen(env.port, () => {
  console.log(`Server running on port ${env.port}`);
});

