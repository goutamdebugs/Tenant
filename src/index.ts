import express from "express";
import swaggerUi from "swagger-ui-express";
import sequelize from "./config/database";
import mainRouter from "./routes/index"; 
import { redisClient } from "./cacse/RedisClient";
import cors from "cors";
import i18next from './config/i18n';
import middleware from 'i18next-http-middleware';
import { GlobalErrorHandler } from './errorhandler/GlobalErrorHandler';
import * as swaggerDocument from "./swagger/swagger.json"; 
import cookieParser from "cookie-parser";
import { auditMiddleware } from "./middlewares/auditMiddleware";
import { startCronJobs } from "./jobs";
import path from "path";
import { globalRateLimiter } from "./middlewares/rateLimiter";
import dotenv from 'dotenv';
dotenv.config(); 
const app = express();

// Middleware
app.use(cookieParser());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use(middleware.handle(i18next));

// CORS
app.use(cors({
  origin: "http://localhost:5173", 
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true 
}));

// Webhook raw body
app.use("/api/payment/webhook", express.raw({ type: "application/json" }));

// JSON parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================================================
// REMOVED: Session middleware completely
// ============================================================================

// Swagger
const swaggerCustomOptions = {
  swaggerOptions: {
    requestInterceptor: (request: any) => {
      request.credentials = 'include';
      return request;
    }
  }
};
app.use("/docs-swagger", swaggerUi.serve, swaggerUi.setup(swaggerDocument, swaggerCustomOptions));

// Routes
app.use("/api", globalRateLimiter);
app.use("/api", mainRouter);

// Error handler
app.use(GlobalErrorHandler);

// Base route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running successfully",
  });
});

// Start server
async function startServer() {
  try {
    await sequelize.authenticate();
    await redisClient.connect();
    console.log("Database Connected Successfully");
    console.log("Redis Connected Successfully");
    startCronJobs();

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log(`Swagger Docs available at http://localhost:${PORT}/docs-swagger`);
    });
  } catch (error) {
    console.error("Database Connection Failed");
    console.error(error);
    process.exit(1);
  }
}

startServer();