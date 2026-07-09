import express from "express";
import swaggerUi from "swagger-ui-express";
import sequelize from "./config/database";
import mainRouter from "./routes/index"; 
import { redisClient } from "./cacse/RedisClient";
import cors from "cors";
import session from "express-session";
import i18next from './config/i18n';
import middleware from 'i18next-http-middleware';
import { GlobalErrorHandler } from './errorhandler/GlobalErrorHandler';
// Import the auto-generated swagger.json file from TSOA.
// Note: Adjust the path below based on where TSOA generates your swagger.json
import * as swaggerDocument from "./swagger/swagger.json"; 
import cookieParser from "cookie-parser";
import { RedisStore } from "connect-redis";
import { auditMiddleware } from "./middlewares/auditMiddleware";
import { startCronJobs } from "./jobs";
import path from "path";
import { globalRateLimiter } from "./middlewares/rateLimiter";
const app = express();
app.use(cookieParser());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use(middleware.handle(i18next));

const customRedisClient = {
    get: async (key: string) => {
        return await redisClient.client.get(key);
    },
    set: async (key: string, value: string, options?: any) => {
        if (options?.PX) {
            await redisClient.client.psetex(key, options.PX, value);
        } else if (options?.EX) {
            await redisClient.client.setex(key, options.EX, value);
        } else {
            await redisClient.client.set(key, value);
        }
    },
    del: async (key: string) => {
        await redisClient.client.del(key);
    }
};
app.use(
    session({
        store: new RedisStore({ client: customRedisClient as any, disableTouch: true}), 
        secret: "abcd",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24 
        }
    })
);
// ============================================================================
//  CORS Middleware 
// ============================================================================
app.use(cors({
  origin: "http://localhost:5173", 
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  
  credentials: true 
}));


app.use("/api/payment/webhook", express.raw({ type: "application/json" }));
// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================================================
// Swagger UI Setup
// ============================================================================
const swaggerCustomOptions = {
  swaggerOptions: {
    requestInterceptor: (request: any) => {
      request.credentials = 'include';
      return request;
    }
  }
};
app.use("/docs-swagger", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// ============================================================================
// API Routes Setup
// ============================================================================
app.use("/api", globalRateLimiter);
app.use("/api", mainRouter);

app.use(GlobalErrorHandler);
// Base Route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running successfully",
  });
});

// ============================================================================
// Start Server
// ============================================================================
async function startServer() {
  try {
    await sequelize.authenticate();
    await redisClient.connect();
    console.log("Database Connected Successfully");
    console.log("Rsdis Connected Successfully");
    startCronJobs();        // Start cron jobs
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
// async function clearAllData() {
//   try {
    
//    const tables = [
//       '"user_roles"', 
//       '"users"', 
//       '"roles"', 
//       '"payment_histories"',
//       '"tenant_editions"', 
//       '"editions"', 
//       '"tenants"'
//     ];
    
//     for (const table of tables) {
//       await sequelize.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE;`);
//       console.log(`Table ${table} cleared!`);
//     }
    
//     console.log(" All data cleared successfully!");
//   } catch (error) {
//     console.error(" Failed to clear data:", error);
//   }
// }
// clearAllData();
startServer();