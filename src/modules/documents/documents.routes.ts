import { Router } from "express";
import { upload } from "./multer.js";
import { 
  uploadDocument, 
  getDocuments, 
  getDocument, 
  searchDocuments, 
  ragQuery,
  deleteDocument 
} from "./documents.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { tenantGuard } from "../../middlewares/tenant.guard.js";
import { usageGuard } from "../../middlewares/usage.guard.js";
import { subscriptionExpiryGuard } from "../../middlewares/subscriptionExpiry.guard.js";
import { updateDocumentIngestionStatus } from "./internal.controller.js";


const router = Router();

router.post("/internal/document-ingestion-status", updateDocumentIngestionStatus);

router.use(requireAuth);
router.use(tenantGuard);
router.use(subscriptionExpiryGuard);

router.get("/", getDocuments);
router.get("/search", searchDocuments);
router.post("/query", ragQuery);
router.get("/:id", getDocument);
router.delete("/:id", deleteDocument);

router.post(
  "/upload",
  requireAuth,
  tenantGuard,
  usageGuard("DOCUMENT_UPLOAD", 1),
  upload.single("file"),
  uploadDocument
);

export default router;
