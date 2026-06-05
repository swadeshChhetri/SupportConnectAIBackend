import type { Request, Response } from "express";
import { getAnalyticsOverview } from "./analytics.service.js";

export const getOverviewController = async (req: Request, res: Response) => {
  try {
    const orgId = req.orgId;
    if (!orgId) {
      return res
        .status(401)
        .json({ success: false, message: "Missing org context" });
    }

    const { from, to } = req.query;

    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (typeof from === "string" && from.trim()) {
      const d = new Date(from);
      if (!isNaN(d.getTime())) fromDate = d;
    }

    if (typeof to === "string" && to.trim()) {
      const d = new Date(to);
      if (!isNaN(d.getTime())) toDate = d;
    }

    const data = await getAnalyticsOverview(orgId, {
      from: fromDate,
      to: toDate,
    });

    return res.json({ success: true, data });
  } catch (err: any) {
    console.error("Analytics overview error:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Failed to load analytics overview",
    });
  }
};
