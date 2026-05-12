import cors from 'cors';
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  createLoopEventBroker,
  type LoopEvent,
  type PublishLoopEventInput,
} from './eventBroker.ts';

function formatSseEvent(event: LoopEvent): string {
  return [
    `id: ${event.id}`,
    `event: ${event.type}`,
    `data: ${JSON.stringify(event)}`,
    '',
  ].join('\n');
}

function isPublishInput(value: unknown): value is PublishLoopEventInput {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return typeof candidate.type === 'string';
}

export function createHoopProxyApp(): Express {
  const app = express();
  const broker = createLoopEventBroker();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      service: 'hoop-proxy',
      status: 'ok',
      listeners: broker.listenerCount(),
    });
  });

  app.get('/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: ready\ndata: ${JSON.stringify({ status: 'connected' })}\n\n`);

    const unsubscribe = broker.subscribe((event) => {
      res.write(formatSseEvent(event));
    });

    const keepAlive = setInterval(() => {
      res.write(': keep-alive\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
      res.end();
    });
  });

  app.post('/events', (req, res) => {
    if (!isPublishInput(req.body)) {
      res.status(400).json({ error: 'Request body must include a string `type`.' });
      return;
    }

    const event = broker.publish(req.body);
    res.status(202).json({ accepted: true, event });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      const message =
        error instanceof Error ? error.message : 'Unexpected hoop-proxy error';
      res.status(500).json({ error: message });
    },
  );

  return app;
}
