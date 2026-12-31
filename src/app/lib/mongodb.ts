import mongoose from 'mongoose';
import { envVars } from '../config/env.js';

let connectionPromise: Promise<typeof mongoose> | null = null;

const connectMongoDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(envVars.MONGODB_URI)
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }

  await connectionPromise;
};

export default connectMongoDB;
