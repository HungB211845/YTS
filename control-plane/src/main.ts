import Fastify from 'fastify';
import cors from '@fastify/cors';
import { registerRoutes } from './routes.js';
import { startResultProcessor } from './result-processor.js';

// Start the background process to handle job results
startResultProcessor().catch(err => {
  console.error('Result processor failed to start:', err);
  process.exit(1);
});

const app = Fastify({ logger: true });
await app.register(cors, { origin: true });
await registerRoutes(app);

const port = Number(process.env.CP_PORT ?? 8080);
app.listen({ port, host: '0.0.0.0' });