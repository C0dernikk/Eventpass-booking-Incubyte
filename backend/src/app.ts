import cors, { CorsOptions } from 'cors';
import express, { Application } from 'express';
import helmet from 'helmet';
import { errorMiddleware } from './middlewares/error.middleware';
import { notFoundMiddleware } from './middlewares/notFound.middleware';
import { apiRouter } from './routes';

const STATIC_ALLOWED_ORIGINS = [
  'https://eventpass-booking-incubyte.vercel.app',
  'http://localhost:5173',
];

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) {
    return true;
  }

  const envOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (STATIC_ALLOWED_ORIGINS.includes(origin) || envOrigins.includes(origin)) {
    return true;
  }

  // Allow any Vercel preview deployment (*.vercel.app)
  try {
    const parsed = new URL(origin);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
}

export function createApp(): Application {
  const app = express();

  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin "${origin}" not allowed by CORS`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.options('/{*splat}', cors(corsOptions));
  app.use(helmet());
  app.use(express.json());

  app.use('/api', apiRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}

export const app = createApp();
