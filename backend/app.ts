import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { initializeDatabase } from './database.ts';
import coursesRouter from './routes/courses.ts';
import dashboardRouter from './routes/dashboard.ts';
import studentsRouter from './routes/students.ts';

export function createApiApp(): express.Express {
  initializeDatabase();

  const app = express();

  // Disable X-Powered-By fingerprint
  app.disable('x-powered-by');

  // Security headers compatible with embedded preview iframe
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    next();
  });

  // Restrict CORS to explicit allowed origins (supports local dual-server dev)
  const allowedOrigins = (
    process.env.CORS_ORIGINS ??
    'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  // Lightweight health endpoint for local verification
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', database: 'sqlite' });
  });

  // REST API routes
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/students', studentsRouter);
  app.use('/api/courses', coursesRouter);

  // Unknown API route handler
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Safe JSON parse & unhandled error middleware
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    console.error('Unhandled API error:', err);
    res.status(err.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
      error: 'An unexpected server error occurred. Please try again.',
    });
  });

  return app;
}
