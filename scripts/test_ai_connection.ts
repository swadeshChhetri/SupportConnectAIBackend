import axios from "axios";
import "dotenv/config";

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

async function testConnection() {
  console.log("=========================================");
  console.log("Checking connection to AI Service...");
  console.log(`Target URL: ${AI_SERVICE_URL}`);
  console.log("=========================================");

  try {
    // 1. Check health
    console.log("1. Sending GET request to /v1/health...");
    const healthRes = await axios.get(`${AI_SERVICE_URL}/v1/health`);
    console.log("   ✅ Health Check Status Code:", healthRes.status);
    console.log("   ✅ Health Check Response:", JSON.stringify(healthRes.data));

    // 2. Check mock RAG query
    console.log("\n2. Sending POST request to /v1/answer...");
    const answerRes = await axios.post(`${AI_SERVICE_URL}/v1/answer`, {
      orgId: "test-org-id",
      question: "Hello, who are you?",
      topK: 1
    });
    console.log("   ✅ Query Status Code:", answerRes.status);
    console.log("   ✅ Query Response:", answerRes.data.answer);
    console.log("\n🎉 SUCCESS: Local Backend is successfully connected to the local AI Service!");
  } catch (error: any) {
    console.error("\n❌ CONNECTION FAILED!");
    if (error.response) {
      console.error(`   Status Code: ${error.response.status}`);
      console.error("   Response Data:", error.response.data);
    } else {
      console.error(`   Error Message: ${error.message}`);
    }
    console.error("\nTips to debug:");
    console.error(`1. Check if the AI Service is running on ${AI_SERVICE_URL}.`);
    console.error("2. Verify that your AI Service terminal has no errors.");
    console.error("3. Check if your backend's .env file has the correct AI_SERVICE_URL.");
  }
}

testConnection();
