// src/middlewares/auditMiddleware.ts
import { Response, NextFunction } from 'express';
import { AuthRequest } from './authMiddleware';
import {AuditLogService} from '../services/audit/AuditLogService';


export const auditMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const originalJson = res.json;
    const auditLogService = new AuditLogService();

    
    res.json = function (body: any) {
        (res as any)._capturedResponseBody = body;
        return originalJson.call(res, body);
    };

    res.on('finish', async () => {
        if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
            try {
                
                const responseBody = (res as any)._capturedResponseBody || null;

                
                await auditLogService.logAction({
                    tenantId: req.user?.tenantId || 0,
                    userId: req.user?.userId || undefined,
                    action: req.method,
                    resource: req.originalUrl,
                    payload: req.body,
                    responseBody: responseBody, 
                    statusCode: res.statusCode,
                    ipAddress: req.ip,
                    userAgent: req.headers['user-agent']
                });
            } catch (err) {
                console.error("Audit Logging Failed:", err);
            }
        }
    });
    next();
};