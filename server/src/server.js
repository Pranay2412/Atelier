import app from './app.js';
import { assertRequiredEnvironment, env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';

async function start() {
  assertRequiredEnvironment();
  await connectDatabase(env.mongoUri);

  const server = app.listen(env.port, () => {
    console.log(`Server listening on port ${env.port}`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  console.error('Server failed to start', error);
  process.exit(1);
});
