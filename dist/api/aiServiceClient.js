import axios from "axios";
const AI_SERVICE_URL = process.env.AI_SERVICE_URL;
// Create a reusable axios instance with config
const api = axios.create({
    baseURL: AI_SERVICE_URL,
    timeout: 12000, // 12s timeout (avoid hanging requests)
});
// Generic delay function for retry backoff
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// export async function askAIService( params: {
//   orgId: string,
//   question: string,
//   history: { sender: string; text: string }[],
//   mode: "DIRECT" | "RAG"
// }) {
//   const payload = {
//     orgId,
//     question,
//     history,
//     topK: 5,
//   };
//   let attempt = 0;
//   const maxAttempts = 3;
//   while (attempt < maxAttempts) {
//     try {
//       console.log("➡️ [AI] Calling FastAPI /v1/answer", {
//         orgId,
//         question,
//         historySize: history.length,
//       });
//       const response = await api.post("/v1/answer", payload);
//       console.log("⬅️ [AI] FastAPI response", response.data);
//       if (!response.data || typeof response.data.answer !== "string") {
//         throw new Error("Invalid AI response format");
//       }
//       return {
//         answer: response.data.answer,
//         sources: response.data.sources ?? [],
//         confidence: response.data.confidence ?? 1.0,
//       };
//     } catch (err: any) {
//       attempt++;
//       console.error("AI SERVICE RAW ERROR:", err);
//       console.error("AXIOS ERROR MESSAGE:", err.message);
//       console.error("AXIOS ERROR RESPONSE:", err.response?.data);
//       console.error("AXIOS ERROR CODE:", err.code);
//       const isLast = attempt === maxAttempts;
//       const errorMsg = err?.response?.data || err.message;
//       console.error(`AI Service Error (attempt ${attempt}):`, errorMsg);
//       if (isLast) {
//         return {
//           answer: "I'm having trouble generating a response right now.",
//           sources: [],
//           confidence: 0,
//         };
//       }
//       // Exponential backoff (1s → 2s → 4s)
//       await wait(1000 * Math.pow(2, attempt - 1));
//     }
//   }
//   // Should never reach here
//   return {
//     answer: "Unexpected error.",
//     sources: [],
//     confidence: 0,
//   };
// };
export async function askAIService(params) {
    const { orgId, query, history, mode } = params;
    // 🔒 Payload is EXPLICIT
    const payload = {
        orgId,
        question: query,
        history,
    };
    // Only enable retrieval if backend allows it
    if (mode === "RAG") {
        payload.topK = 5;
    }
    let attempt = 0;
    const maxAttempts = 3;
    while (attempt < maxAttempts) {
        try {
            console.log("➡️ [AI] Calling FastAPI /v1/answer", {
                orgId,
                mode,
                historySize: history.length,
            });
            const response = await api.post("/v1/answer", payload);
            console.log("⬅️ [AI] FastAPI response", response.data);
            if (!response.data || typeof response.data.answer !== "string") {
                throw new Error("Invalid AI response format");
            }
            return {
                answer: response.data.answer,
                sources: response.data.sources ?? [],
                confidence: response.data.confidence ?? 1.0,
            };
        }
        catch (err) {
            attempt++;
            console.error("AI SERVICE ERROR:", err?.message);
            if (attempt === maxAttempts) {
                return {
                    answer: "I'm having trouble generating a response right now.",
                    sources: [],
                    confidence: 0,
                };
            }
            await wait(1000 * Math.pow(2, attempt - 1));
        }
    }
    return {
        answer: "Unexpected error.",
        sources: [],
        confidence: 0,
    };
}
export const askAISuggestionService = async (orgId, subject, description) => {
    try {
        const response = await api.post("/v1/ticket/suggest", {
            orgId,
            subject,
            description,
        });
        return response.data;
    }
    catch (err) {
        console.error("AI Ticket Suggest Error:", err?.response?.data || err.message);
        return {
            answer: "Unable to generate suggestion.",
            sources: [],
            confidence: 0,
        };
    }
};
