import axios from "axios";

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";
const INGEST_URL = process.env.FASTAPI_INGEST_URL || `${AI_SERVICE_URL}/v1/ingest/document`;

export const triggerDocumentIngestion = async (payload: {
  documentId: string;
  orgId: string;
  fileKey: string;
  url: string;
}) => {
  try {
    const res = await axios.post(
      INGEST_URL,
      payload,
      { headers: { "Content-Type": "application/json" },    timeout: 60000 }
    );
    return res.data;
  } catch (err: any) {
    console.error("FastAPI ingestion error:", err?.response?.data || err.message);
    return { status: "failed_to_start" };
  }
};
