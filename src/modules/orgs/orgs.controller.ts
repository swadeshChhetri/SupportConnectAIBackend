import { Request, Response } from "express";
import * as service from "./orgs.service.js";

export const listPlatformOrgs = async (req: Request, res: Response) => {
  const data = await service.getAllOrgsWithUsage();
  res.json({ success: true, data });
};

export const getPlatformOrgDetail = async (req: Request, res: Response) => {
  const data = await service.getOrgDetail(req.params.id);
  res.json({ success: true, data });
};

export const updatePlatformOrgStatus = async (req: Request, res: Response) => {
  const { status } = req.body;

  if (!["ACTIVE", "DISABLED"].includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid status" });
  }

  const data = await service.updateOrgStatus(req.params.id, status);

  res.json({ success: true, data });
};