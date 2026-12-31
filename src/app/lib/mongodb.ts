
import mongoose from 'mongoose';
import { envVars } from '../config/env.js';

const connectMongoDB = async (): Promise<void> => {
  try {
    await mongoose.connect(envVars.MONGODB_URI);

    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};

export default connectMongoDB;
