import { Request, Response, NextFunction } from 'express';
import { IJwtPayload } from '../types/user';

/**
 * Extend Express Request to include tenant and user info
 */
export interface AuthenticatedRequest extends Request {
  user?: IJwtPayload;
  tenantId?: string;
}

/**
 * Middleware to enforce tenant isolation
 * Ensures that all queries are scoped to the authenticated user's tenant
 */
export const tenantFilter = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const { tenantId, role } = req.user;

  // Super admin can specify a tenantId in the query/body, otherwise they see everything
  if (role === 'super_admin') {
    const providedTenantId = req.query.tenantId || req.body.tenantId;
    if (providedTenantId) {
      req.tenantId = String(providedTenantId);
    }
  } else {
    // Other roles are strictly locked to their tenant
    if (!tenantId) {
      return res.status(403).json({ 
        message: 'Access denied. No tenant association found.' 
      });
    }
    req.tenantId = tenantId;
  }

  next();
};

/**
 * Helper to build a tenant-scoped query object
 */
export const buildTenantQuery = (req: AuthenticatedRequest, baseQuery: any = {}) => {
  if (req.tenantId) {
    return { ...baseQuery, tenantId: req.tenantId };
  }
  return baseQuery;
};
