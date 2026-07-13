import { Request, Response, NextFunction } from "express";
import { ABACService, ABACUser, ABACResource, ABACEnvironment } from "../services/auth/ABACService";
import { UserFriendlyException } from "../dtos/common/UserFriendlyException";
import Resource from "../db/models/Resource"; 

const abacService = new ABACService();

export interface ABACRequest extends Request {
  abacResult?: {
    allowed: boolean;
    policyId?: number;
    policyName?: string;
  };
}

export interface ABACOptions {
  resourceType: string;
  action: string;
  getResource?: (req: Request) => any;
  getResourceId?: (req: Request) => number | string;
}

export const abacMiddleware = (options: ABACOptions) => {
  return async (req: ABACRequest, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user;
      if (!user) {
        throw new UserFriendlyException('Unauthorized', 401);
      }

      // Build ABAC User
      const abacUser: ABACUser = {
        userId: user.userId || user.id,
        tenantId: user.tenantId,
        roles: user.roles || [],
        department: user.department,
        designation: user.designation,
        clearanceLevel: user.clearanceLevel || 1
      };

      // Build ABAC Resource
      let resource: ABACResource = {
        type: options.resourceType,
        tenantId: user.tenantId
      };

      
      if (options.getResourceId) {
        const resourceId = options.getResourceId(req);
        if (resourceId) {
          const dbResource = await Resource.findByPk(resourceId);
          if (dbResource) {
            resource = {
              ...resource,
              id: dbResource.id,
              type: dbResource.type,
              classification: dbResource.classification,
              department: dbResource.department,
              ownerId: dbResource.ownerId,
              tenantId: dbResource.tenantId
            };
          }
        }
      }

      // If custom resource getter provided
      if (options.getResource) {
        const resourceData = options.getResource(req);
        resource = {
          ...resource,
          ...resourceData
        };
      }

      // Build Environment
      const environment: ABACEnvironment = {
        timestamp: new Date(),
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'] as string,
        timeOfDay: getTimeOfDay()
      };

      // Evaluate
      const result = await abacService.evaluate(
        abacUser,
        resource,
        options.action,
        environment
      );

      req.abacResult = result;

      if (!result.allowed) {
        throw new UserFriendlyException(
          `Access denied: You cannot ${options.action} this ${options.resourceType}`,
          403
        );
      }

      next();
    } catch (error: any) {
      const statusCode = error.statusCode || 403;
      res.status(statusCode).json({
        Success: false,
        Result: null,
        Error: error.message || 'Access denied',
        UnAuthorizedRequest: statusCode === 403,
        StatusCode: statusCode
      });
    }
  };
};

const getTimeOfDay = (): 'office-hours' | 'evening' | 'night' | 'weekend' => {
  const date = new Date();
  const day = date.getDay();
  const hour = date.getHours();

  if (day === 0 || day === 6) {
    return 'weekend';
  }

  if (hour >= 9 && hour < 17) {
    return 'office-hours';
  } else if (hour >= 17 && hour < 21) {
    return 'evening';
  } else {
    return 'night';
  }
};