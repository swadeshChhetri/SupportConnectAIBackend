import axios from "axios";
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";
if (!GROQ_API_KEY) {
    console.warn("⚠️ Missing GROQ_API_KEY environment variable!");
}
export async function generateAIResponse(userMessage) {
    try {
        const response = await axios.post(GROQ_API_URL, {
            model: GROQ_MODEL,
            messages: [
                {
                    role: "system",
                    content: "You are a helpful AI support assistant. Keep responses short and clear.",
                },
                { role: "user", content: userMessage },
            ],
            max_tokens: 200,
            temperature: 0.4,
        }, {
            headers: {
                Authorization: `Bearer ${GROQ_API_KEY}`,
                "Content-Type": "application/json",
            },
        });
        const content = response.data?.choices?.[0]?.message?.content ||
            "Sorry, I couldn't understand that.";
        return content;
    }
    catch (error) {
        console.error("Groq AI Error:", error.response?.data || error.message);
        return "Something went wrong while generating a response.";
    }
}
export async function* generateAIResponseStream(userMessage) {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            stream: true, // IMPORTANT
            messages: [
                { role: "system", content: "You are a helpful AI assistant." },
                { role: "user", content: userMessage },
            ],
            max_tokens: 200,
            temperature: 0.4,
        }),
    });
    if (!response.body) {
        throw new Error("Groq streaming: no response body.");
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
        const { value, done } = await reader.read();
        if (done)
            break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        // Keep last partial line in buffer
        buffer = lines.pop() || "";
        for (const line of lines) {
            if (!line.trim() || !line.startsWith("data:"))
                continue;
            const payload = line.replace("data:", "").trim();
            if (payload === "[DONE]")
                return;
            try {
                const json = JSON.parse(payload);
                const delta = json?.choices?.[0]?.delta?.content;
                if (delta) {
                    yield delta;
                }
            }
            catch {
                // Ignore malformed lines
            }
        }
    }
}
