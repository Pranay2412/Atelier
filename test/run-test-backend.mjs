import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import dotenv from 'dotenv';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { seedTestDatabase } from './seed-test-db.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(testDirectory, '.env.test') });

const memoryServer = await MongoMemoryReplSet.create({
  replSet: { count: 1, storageEngine: 'wiredTiger' },
});
const uri = memoryServer.getUri();
await seedTestDatabase(uri);

const backend = spawn(process.execPath, ['server/src/server.js'], {
  cwd: path.resolve(testDirectory, '..'),
  env: {
    ...process.env,
    MONGO_URI: uri,
    NODE_ENV: 'test',
    PORT: '5000',
    NODE_OPTIONS:
      '--import=' +
      pathToFileURL(path.join(testDirectory, 'mock-cloudinary.mjs')).href,
  },
  stdio: 'inherit',
});

async function waitForBackend() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch('http://127.0.0.1:5000/api/health');
      if (response.ok) return;
    } catch {
      // Wait for the test backend to start.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Test backend did not become ready');
}

let stopping = false;
let backendExitPromise;

function waitForBackendExit() {
  if (!backendExitPromise) {
    backendExitPromise = new Promise((resolve) => {
      backend.once('exit', resolve);
    });
  }
  return backendExitPromise;
}

async function stop() {
  if (stopping) return;
  stopping = true;
  backend.kill('SIGTERM');
  await waitForBackendExit();
  await memoryServer.stop();
}

process.once('SIGTERM', async () => {
  await stop();
  process.exit(0);
});
process.once('SIGINT', async () => {
  await stop();
  process.exit(0);
});

backend.once('exit', async (code) => {
  if (!stopping) {
    await memoryServer.stop();
    process.exit(code || 1);
  }
});

try {
  await waitForBackend();
} catch (error) {
  await stop();
  throw error;
}
console.log('Test backend ready');

setInterval(() => {}, 1000);
