// src/modules/widget/widget.routes.ts
import { Router } from "express";
import {
  createSession,
  getHistory,
  closeSession,
  getTheme,
} from "./widget.controller.js";
import { requireWidgetAuth } from "../../middlewares/widgetAuth.middleware.js";
import { uploadWidgetFile } from "./widget.controller.js";
import { upload } from "./multer.js"

const router = Router();

router.use(requireWidgetAuth);

router.post("/session", createSession);
router.get("/theme/:identifier", getTheme);
router.post(
  "/session/:sessionId/upload",
  upload.single("file"),
  uploadWidgetFile
);
router.get("/history/:sessionId", getHistory);
router.post("/close", closeSession);

export default router;
