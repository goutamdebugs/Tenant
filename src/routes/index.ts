import express from "express";
import { AnalyticsRoute } from "./analytics/AnalyticsRoute";
import { AuthRouter } from "./auth/AuthRouter";   
import { UserRoute } from "./user/UserRoute";
import { ABACRouter } from "./abac/ABACRouter";

// Import Services
import { EditionService } from "../services/edition/EditionService";
import { TenantService } from "../services/tenant/TenantService";
import { UserService } from "../services/user/UserService";
import { RoleService } from "../services/role/RoleService";

// Import Controllers
import { EditionController } from "../controllers/edition/EditionController";
import { TenantController } from "../controllers/tenant/TenantController";
import { UserController } from "../controllers/user/UserController";
import { RoleController } from "../controllers/role/RoleController";
import { AuthController } from "../controllers/auth/AuthController"; 

// Import Routes
import { EditionRoute } from "./edition/EditionRoute";
import { TenantRoute } from "./tenant/TenantRoute";
import { RoleRoute } from "./role/RoleRouter";
import { MediaRoute } from "./media/MediaRoute";
import { StreamMediaRoute } from "./media/StreamMediaRoute";
import { PaymentRoute } from "./payment/PaymentRoute";

const router = express.Router();

// ============================================================================
// Auth Routes (Public) - Mounted under /auth
// ============================================================================
const userService = new UserService();
const userController = new UserController(userService);
const authController = new AuthController(userService);   
const authRouter = new AuthRouter(authController);        
router.use("/auth", authRouter.router);

// ============================================================================
// Edition Routes
// ============================================================================
const editionService = new EditionService();
const editionController = new EditionController(editionService);
const editionRoute = new EditionRoute(editionController);
router.use("/editions", editionRoute.router);

// ============================================================================
// Tenant Routes
// ============================================================================
const tenantService = new TenantService();
const tenantController = new TenantController(tenantService);
const tenantRoute = new TenantRoute(tenantController);
router.use("/tenants", tenantRoute.router);

// ============================================================================
// User Management Routes (Protected CRUD) - Mounted under /users
// ============================================================================
const userRouter = new UserRoute(userController);
router.use("/users", userRouter.router);

// ============================================================================
// Payment Routes
// ============================================================================
router.use("/payment", new PaymentRoute().router);

// ============================================================================
// Role Routes
// ============================================================================
const roleService = new RoleService();
const roleController = new RoleController(roleService);
const roleRouter = new RoleRoute(roleController);
router.use("/roles", roleRouter.router);

// ============================================================================
// Analytics Routes
// ============================================================================
router.use("/analytics", new AnalyticsRoute().router);

// ============================================================================
// Media Routes
// ============================================================================
router.use("/media", new MediaRoute().router);
router.use("/stream-media", new StreamMediaRoute().router);
// ===============
const abacRouter = new ABACRouter();
router.use("/abac", abacRouter.router);
// ============================================================================
// Health Check
// ============================================================================
router.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

export default router;