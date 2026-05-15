import 'dotenv/config';
import app from './app';
import mongoose from 'mongoose';

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI environment variable is required in .env');
  process.exit(1);
}

let retryInterval: NodeJS.Timeout | null = null;

/**
 * Robust Database Connection with Retry Logic
 */
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB Connected successfully');
    
    if (retryInterval) {
      clearInterval(retryInterval);
      retryInterval = null;
    }
  } catch (error: any) {
    console.error('❌ MongoDB Connection Error:', error.message);
    
    if (!retryInterval) {
      console.log('⏳ Retrying connection every 5 seconds...');
      retryInterval = setInterval(connectDB, 5000);
    }
  }
};

/**
 * Start Server
 */
const server = app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🚀 EDUCATION ERP BACKEND SERVER (TypeScript)');
  console.log('='.repeat(60));
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`📡 API URL: http://localhost:${PORT}/api`);
  console.log('='.repeat(60) + '\n');
});

// Initialize DB Connection
connectDB();

/**
 * Graceful Shutdown
 */
const gracefulShutdown = () => {
  console.log('👋 SIGTERM/SIGINT received: closing server...');
  server.close(async () => {
    console.log('HTTP server closed.');
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Prevent server crash on unhandled errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
});

// Triggering restart for auth.js changes
