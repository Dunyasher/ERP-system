import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { errorHandler } from './middlewares/errorHandler';
import apiRouter from './routes/index';

const app = express();

// Global Logger
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`📡 [${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// CORS Configuration
const allowedOrigins = process.env.CLIENT_URL 
  ? process.env.CLIENT_URL.split(',').map(url => url.trim())
  : process.env.FRONTEND_URL 
    ? [process.env.FRONTEND_URL]
    : [];

app.use(cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Range', 'X-Content-Range', 'Authorization'],
  optionsSuccessStatus: 200
}));

// Payload & Parsing Optimization
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Legacy Field Mapper
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.body && req.body.collegeld) {
    req.body.tenantId = req.body.collegeld;
    req.body.collegeId = req.body.collegeld;
    delete req.body.collegeld;
  }
  next();
});

// Static Assets
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Mount Central API Router
app.use('/api', apiRouter);

// Health Check (Root level)
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// 404 Handler for API
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({ 
    success: false,
    message: 'TS_BACKEND: API endpoint not found', 
    path: req.originalUrl,
    method: req.method
  });
});

// Global Error Handler
app.use(errorHandler);

export default app;
