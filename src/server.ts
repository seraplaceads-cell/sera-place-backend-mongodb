import type { Request, Response } from 'express';
import app from './app.js';
import connectMongoDB from './app/lib/mongodb.js';

const handler = async (req: Request, res: Response): Promise<void> => {
  try {
    await connectMongoDB();
    app(req, res);
  } catch (error) {
    console.error('Serverless request error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

export default handler;
