import { Router } from 'express';
import { getPublicConfigStatus } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'Smart Content Interpreter API',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    config: getPublicConfigStatus(),
  });
});
