
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db.js';



export const requireWidgetAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const widgetKey = req.headers["x-widget-key"];

  if (!widgetKey || typeof widgetKey !== "string") {
    return res.status(401).json({
      success: false,
      message: "Widget not authorized",
    });
  }

  const org = await prisma.org.findUnique({
    where: { widgetApiKey: widgetKey },
    select: { id: true },
  });

  if (!org) {
    return res.status(401).json({
      success: false,
      message: "Invalid widget key",
    });
  }

  req.orgId = org.id;

  next();
};