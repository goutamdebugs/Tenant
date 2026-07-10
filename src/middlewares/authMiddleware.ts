import { Request, Response, NextFunction } from "express";
import { JwtUtility } from "../shared/JwtUtility";
import { UserFriendlyException } from "../dtos/common/UserFriendlyException";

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
        // Get token from Authorization header
        let token = req.headers.authorization;
        if (!token || !token.startsWith('Bearer ')) {
            throw new UserFriendlyException("Access token required", 401);
        }

        token = token.split(' ')[1];
        if (!token) {
            throw new UserFriendlyException("Access token required", 401);
        }
        // Verify token
        let decoded: any;
        try {
            decoded = JwtUtility.verifyAccessToken(token);
        } catch (error: any) {
            if (error.message === 'TOKEN_EXPIRED') {
                throw new UserFriendlyException("Access token expired", 401);
            }
            throw new UserFriendlyException("Invalid access token", 401);
        }

        // Set user data in request
        req.user = {
            userId: decoded.userId,
            tenantId: decoded.tenantId,
            roles: decoded.roles || []
        };

        // Optional: Verify tenant header matches
        const headerTenantId = parseInt(req.headers['x-tenant-id'] as string);
        if (headerTenantId && headerTenantId !== decoded.tenantId) {
            throw new UserFriendlyException("Tenant mismatch", 403);
        }

        next();
    } catch (error: any) {
        const statusCode = error.statusCode || 401;
        res.status(statusCode).json({
            Success: false,
            Result: null,
            Error: error.message || "Unauthorized",
            UnAuthorizedRequest: statusCode === 401,
            StatusCode: statusCode,
            Code: error.code || null
        });
    }
};