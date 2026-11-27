import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from './env.js';

let mongodInstance = null;
let connectPromise = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectPromise) {
    return connectPromise;
  }

  connectPromise = (async () => {
    let uri = env.MONGODB_URI;

    if (!uri) {
      if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
        throw new Error(
          'MONGODB_URI environment variable is required when running on serverless platforms.'
        );
      }

      const { MongoMemoryServer } = await import('mongodb-memory-server');
      const dbDir = path.resolve(process.cwd(), '.mongodb-data');
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }

      try {
        mongodInstance = await MongoMemoryServer.create({
          instance: {
            dbPath: dbDir,
            storageEngine: 'wiredTiger',
          },
        });
      } catch {
        try {
          mongodInstance = await MongoMemoryServer.create();
        } catch (memErr) {
          throw new Error(
            `Unable to start embedded MongoDB (${memErr.message}). Please set MONGODB_URI to a MongoDB Atlas or external MongoDB connection string.`
          );
        }
      }

      uri = mongodInstance.getUri();
    }

    await mongoose.connect(uri, {
      dbName: 'charlex_flow',
      serverSelectionTimeoutMS: 10000,
    });

    return mongoose.connection;
  })();

  try {
    return await connectPromise;
  } catch (err) {
    connectPromise = null;
    throw err;
  }
}

export async function disconnectDB() {
  connectPromise = null;
  await mongoose.disconnect();
  if (mongodInstance) {
    await mongodInstance.stop();
    mongodInstance = null;
  }
}
