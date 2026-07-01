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
        const authHeader = req.headers.authorization;

        // Check if the authorization header exists and has the correct format
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            throw new UserFriendlyException("Authorization header is missing or invalid", 401);
        }

        const token = authHeader.split(" ")[1];
        if (!token) {
            throw new UserFriendlyException("Token is missing", 401);
        }

        // Decode and verify the token using the centralized utility
        const decoded = JwtUtility.verifyToken(token) as CustomJwtPayload;

        // Validate the payload. Checked tenantId against undefined to allow '0' if such ID exists
        if (!decoded || !decoded.userId || decoded.tenantId === undefined) {
            throw new UserFriendlyException("Unauthorized access: Invalid token payload", 401);
        }

        // Attach the decoded user data to the request object for downstream controllers
        req.user = {
            userId: decoded.userId,
            tenantId: decoded.tenantId,
            roles: decoded.roles || []
        };

        next();

    } catch (error: any) {
        console.error("Auth Middleware Error:", error.message);
        
        // Return a standard response matching the global ResponseDto structure
        res.status(401).json({
            Success: false,
            Result: null,
            Error: error.message || "Unauthorized: Invalid or expired token",
            UnAuthorizedRequest: true,
            StatusCode: 401
        });
        
        return;
    }
};