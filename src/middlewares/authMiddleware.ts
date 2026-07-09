import { Request, Response, NextFunction } from "express";
import { JwtPayload } from "jsonwebtoken";
import { UserFriendlyException } from "../dtos/common/UserFriendlyException";
import { JwtUtility } from "../shared/JwtUtility";

export interface CustomJwtPayload extends JwtPayload {
    userId: number;
    tenantId: number;
    roles: string[];
}

export interface AuthRequest extends Request {
    user?: {
        userId: number;
        tenantId: number;
        roles: string[];
    };
}

export const authMiddleware = (
    req: AuthRequest,
    res: Response,
    next: NextFunction
): void => {
    try {
        
        const sessionReq = req as any;
        if (!sessionReq.session || !sessionReq.session.userId) {
            throw new UserFriendlyException("Session expired or revoked. Please log in again.", 401);
        }


       const trueTenantId = sessionReq.session.tenantId; 
        const headerTenantIdStr = req.headers['x-tenant-id'];
        let finalTenantId = trueTenantId;

        if (headerTenantIdStr) {
            const headerTenantId = parseInt(headerTenantIdStr as string);
            if (headerTenantId !== trueTenantId) {
                throw new UserFriendlyException("Forbidden: You cannot access this tenant's data", 403);
            }
            finalTenantId = headerTenantId;
        }

      
        req.user = {
            userId: sessionReq.session.userId,
            tenantId: finalTenantId,
            roles: sessionReq.session.roles || []
        };

        
        next();

// =======================================================

        // let token = req.cookies?.accessToken;

        
        // if (!token) {
        //     const authHeader = req.headers.authorization;
        //     if (authHeader && authHeader.startsWith("Bearer ")) {
        //         token = authHeader.split(" ")[1];
        //     }
        // }

        // if (!token) {
        //     throw new UserFriendlyException("Token is missing. Please log in.", 401);
        // }

    
        // const decoded = JwtUtility.verifyToken(token) as CustomJwtPayload;

        // if (!decoded || !decoded.userId || decoded.tenantId === undefined) {
        //     throw new UserFriendlyException("Unauthorized access: Invalid token payload", 401);
        // }


        // const trueTenantId = decoded.tenantId; 
        // const headerTenantIdStr = req.headers['x-tenant-id'];
        // let finalTenantId = trueTenantId;

        // if (headerTenantIdStr) {
        //     const headerTenantId = parseInt(headerTenantIdStr as string);
            

        //     if (headerTenantId !== trueTenantId) {
        //         throw new UserFriendlyException("Forbidden: You cannot access this tenant's data", 403);
        //     }
        //     finalTenantId = headerTenantId;
        // }

        
        // req.user = {
        //     userId: decoded.userId,
        //     tenantId: finalTenantId,
        //     roles: decoded.roles || []
        // };

        // next();
// ======================================================
    } catch (error: any) {
        console.error("Auth Middleware Error:", error.message);
        
        
        const statusCode = error.statusCode || 401;
        
        res.status(statusCode).json({
            Success: false,
            Result: null,
            Error: error.message || "Unauthorized: Invalid or expired token",
            UnAuthorizedRequest: statusCode === 401, 
            StatusCode: statusCode
        });
    }
};


// export const authMiddleware = (
//     req: AuthRequest,
//     res: Response,
//     next: NextFunction
// ): void => {
//     try {
    
//         const sessionReq = req as any; 
        
//         if (!sessionReq.session || !sessionReq.session.userId) {
//             throw new UserFriendlyException("Session expired or revoked. Please log in again.", 401);
//         }


//         let token = req.cookies?.accessToken;
//         if (!token) {
//             const authHeader = req.headers.authorization;
//             if (authHeader && authHeader.startsWith("Bearer ")) {
//                 token = authHeader.split(" ")[1];
//             }
//         }

//         if (!token) {
//             throw new UserFriendlyException("Token is missing. Please log in.", 401);
//         }
//         const decoded = JwtUtility.verifyToken(token) as CustomJwtPayload;

//         if (!decoded || !decoded.userId || decoded.tenantId === undefined) {
//             throw new UserFriendlyException("Unauthorized access: Invalid token payload", 401);
//         }

    
//         if (sessionReq.session.userId !== decoded.userId) {
//              throw new UserFriendlyException("Session and Token mismatch! Security breach detected.", 403);
//         }

//         const trueTenantId = decoded.tenantId; 
//         const headerTenantIdStr = req.headers['x-tenant-id'];
//         let finalTenantId = trueTenantId;

//         if (headerTenantIdStr) {
//             const headerTenantId = parseInt(headerTenantIdStr as string);
//             if (headerTenantId !== trueTenantId) {
//                 throw new UserFriendlyException("Forbidden: You cannot access this tenant's data", 403);
//             }
//             finalTenantId = headerTenantId;
//         }

//         req.user = {
//             userId: decoded.userId,
//             tenantId: finalTenantId,
//             roles: decoded.roles || []
//         };

//         next();

//     } catch (error: any) {
//         console.error("Auth Middleware Error:", error.message);
//         const statusCode = error.statusCode || 401;
        
//         res.status(statusCode).json({
//             Success: false,
//             Result: null,
//             Error: error.message || "Unauthorized: Invalid or expired token",
//             UnAuthorizedRequest: statusCode === 401, 
//             StatusCode: statusCode
//         });
//     }
// };