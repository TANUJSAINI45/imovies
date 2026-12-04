import mongoose from 'mongoose';
import env from './env.js';

let cachedPromise = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (process.env.VERCEL && !process.env.MONGO_URI) {
    throw new Error('MONGO_URI environment variable is not configured in Vercel Project Settings.');
  }

  try {
    mongoose.set('strictQuery', true);
    if (!cachedPromise) {
      cachedPromise = mongoose.connect(env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
      });
    }
    const conn = await cachedPromise;
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    cachedPromise = null;
    console.error(`[MongoDB] Connection error: ${error.message}`);
    if (!process.env.VERCEL) {
      process.exit(1);
    }
    throw error;
  }
};

export default connectDB;
