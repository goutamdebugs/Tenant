import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
import AbacPolicy from "../../db/models/AbacPolicy";
import Resource from "../../db/models/Resource";

export interface ABACUser {
  userId: number;
  tenantId: number;
  roles: string[];
  department?: string;
  designation?: string;
  clearanceLevel?: number;
}

export interface ABACResource {
  id?: number;
  type: string;
  classification?: string;
  department?: string;
  ownerId?: number;
  tenantId: number;
}

export interface ABACEnvironment {
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
  timeOfDay: 'office-hours' | 'evening' | 'night' | 'weekend';
}

export class ABACService {
  /**
   * Evaluate if user can perform action on resource
   */
  async evaluate(
    user: ABACUser,
    resource: ABACResource,
    action: string,
    environment: ABACEnvironment
  ): Promise<{ allowed: boolean; policyId?: number; policyName?: string }> {
    // 1. Get all active policies for tenant
    const policies = await this.getActivePolicies(user.tenantId);

    if (policies.length === 0) {
      // No policies - default deny
      return { allowed: false };
    }

    // 2. Check each policy (highest priority first)
    for (const policy of policies) {
      const matches = this.matchesPolicy(policy, user, resource, action, environment);
      
      if (matches) {
        return {
          allowed: policy.effect === 'ALLOW',
          policyId: policy.id,
          policyName: policy.name
        };
      }
    }

    // 3. No matching policy - default deny
    return { allowed: false };
  }

  /**
   * Check if a policy matches all conditions
   */
  private matchesPolicy(
    policy: any,
    user: ABACUser,
    resource: ABACResource,
    action: string,
    environment: ABACEnvironment
  ): boolean {
    // Subject check (User roles)
    if (policy.subjectRoles && policy.subjectRoles.length > 0) {
      if (!user.roles || !user.roles.some((r: string) => policy.subjectRoles.includes(r))) {
        return false;
      }
    }

    // Resource type check
    if (policy.resourceType && resource.type !== policy.resourceType) {
      return false;
    }

    // Action check
    if (policy.action && action !== policy.action) {
      return false;
    }

    // Department check (SAME = same as user)
    if (policy.resourceDepartment === 'SAME') {
      if (user.department && resource.department && user.department !== resource.department) {
        return false;
      }
    } else if (policy.resourceDepartment) {
      if (resource.department !== policy.resourceDepartment) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get all active policies for tenant
   */
  private async getActivePolicies(tenantId: number): Promise<any[]> {
    return await AbacPolicy.findAll({
      where: {
        tenantId,
        isActive: true
      },
      order: [['id', 'ASC']]
    });
  }

  /**
   * Check if user has any of the required roles
   */
  async hasRole(user: ABACUser, roles: string[]): Promise<boolean> {
    if (!user.roles) return false;
    return user.roles.some((r: string) => roles.includes(r));
  }

  /**
   * Check if user owns the resource
   */
  isOwner(user: ABACUser, resource: ABACResource): boolean {
    return resource.ownerId === user.userId;
  }

  /**
   * Get user's clearance level
   */
  getClearanceLevel(user: ABACUser): number {
    return user.clearanceLevel || 1;
  }

  /**
   * Check if user has clearance for resource classification
   */
  hasClearance(user: ABACUser, resource: ABACResource): boolean {
    const userLevel = user.clearanceLevel || 1;
    const resourceLevel = this.getClassificationLevel(resource.classification || 'public');
    return userLevel >= resourceLevel;
  }

  private getClassificationLevel(classification: string): number {
    const levels: Record<string, number> = {
      'public': 1,
      'internal': 2,
      'confidential': 3,
      'top-secret': 4
    };
    return levels[classification] || 1;
  }
}