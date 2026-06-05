import { Request, Response, NextFunction } from "express";

export const tenantGuard = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user || !req.user.orgId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: orgId missing"
    });
  }

  req.orgId = req.user.orgId;
  next();
};

