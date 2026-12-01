import mongoose from 'mongoose';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { usingMemoryStore } from './services/store.js';

async function main() {
  if (!usingMemoryStore) {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.MONGODB_URI);
    console.log(`Connected to MongoDB at ${env.MONGODB_URI}`);
  } else {
    console.log('Using in-memory store (USE_MEMORY_STORE=true)');
  }

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`MockFlow API listening on http://localhost:${env.PORT}`);
    console.log(`Health check: http://localhost:${env.PORT}/health`);
  });
}

main().catch((err) => {
  console.error('Failed to start MockFlow server', err);
  process.exit(1);
});
