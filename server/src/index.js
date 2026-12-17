import { createApp } from './app.js';
import { config, isAiConfigured } from './config.js';

// Safety net: a stray async error inside a third-party library (e.g. the PDF
// engine) must never take the whole API down. Log it and keep serving.
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err);
});

const app = createApp();

const server = app.listen(config.port, () => {
  const parser =
    config.parserMode === 'heuristic' || !isAiConfigured()
      ? 'built-in heuristic parser (no API key needed)'
      : `Claude AI (${config.anthropic.model}) with heuristic fallback`;
  console.log(`\n  Resume2Portfolio API running on http://localhost:${config.port}`);
  console.log(`  Parser: ${parser}\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  Port ${config.port} is already in use. Stop the other server or set PORT in server/.env.\n`);
  } else {
    console.error('[server]', err);
  }
  process.exit(1);
});
