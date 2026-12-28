import { createApp } from './app.js';
import { env, getPublicConfigStatus } from './config/env.js';

const app = createApp();

const server = app.listen(env.port, () => {
  const status = getPublicConfigStatus();
  console.log('');
  console.log(`Smart Content Interpreter API listening on http://localhost:${env.port}`);
  console.log(`  Health:           http://localhost:${env.port}/health`);
  console.log(`  API test:         http://localhost:${env.port}/api/test`);
  console.log(`  Gemini model:     ${status.geminiModel} (${status.geminiConfigured ? 'configured' : 'NOT configured — set GEMINI_API_KEY'})`);
  console.log(`  YouTube provider: ${status.youtubeProvider} (${status.youtubeConfigured ? `configured, mode=${status.youtubeMode}` : 'NOT configured — set SUPADATA_API_KEY'})`);
  console.log('');
});

function shutdown(signal: string) {
  console.log(`\nReceived ${signal}. Closing server gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
