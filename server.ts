import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeClientRequest, ValidationError } from './server/analyzePipeline.ts';
import { GeminiServiceError } from './server/geminiService.ts';
import { DEMO_SAMPLES } from './server/samples.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  // Handle malformed JSON request bodies cleanly
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: 'Malformed JSON payload. Please verify your request body and try again.',
        code: 'MALFORMED_REQUEST_JSON',
      });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() !== '' &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({
      status: 'ok',
      service: 'BriefReady',
      aiConfigured: hasGeminiKey,
    });
  });

  app.get('/api/samples', (_req, res) => {
    res.json({ samples: DEMO_SAMPLES });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const result = await analyzeClientRequest(req.body);
      res.json(result);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({
          error: error.message,
          code: 'VALIDATION_ERROR',
        });
        return;
      }

      if (error instanceof GeminiServiceError) {
        res.status(error.statusCode).json({
          error: error.message,
          code: error.code,
        });
        return;
      }

      // Do not log req.body or expose internal stack traces to the client
      console.error('Unexpected error during analysis pipeline.');
      res.status(500).json({
        error: 'An unexpected error occurred while analyzing the request. Please try again.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isDevMode =
    process.env.NODE_ENV === 'development' ||
    process.env.npm_lifecycle_event === 'dev';
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (!isDevMode && fs.existsSync(distIndex));
  const port = Number(process.env.PORT) || 3000;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndex);
    });
  } else {
    console.warn(`Warning: production build directory not found at ${distDir}. Run "npm run build" first.`);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BriefReady server listening on http://0.0.0.0:${port}`);
  });
}

// Only start HTTP listener when executed directly (allows importing createApp in tests)
const isDirectExecution = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(__filename);
  }
})();

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Failed to start BriefReady server:', err instanceof Error ? err.message : 'Unknown error');
    process.exit(1);
  });
}
