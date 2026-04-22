import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const CHAT_MODEL = process.env.CHAT_MODEL || "tinyllama"; 
const EMBEDDING_MODEL = "nomic-embed-text";

// Generate embedding
export async function getEmbedding(text) {
  try {
    const response = await axios.post(
      `${OLLAMA_BASE_URL}/api/embeddings`,
      {
        model: EMBEDDING_MODEL,
        prompt: text,
      }
    );
    return response.data.embedding;
  } catch (error) {
    console.error("❌ Embedding Error:", error.message);
    throw error;
  }
}

// Generate chat response
export async function generateChatResponse(prompt) {
  try {
    console.log("🤖 Using model:", CHAT_MODEL);
    
    const response = await axios.post(
      `${OLLAMA_BASE_URL}/api/generate`,
      {
        model: CHAT_MODEL,
        prompt: prompt,
        stream: false,
        options: {
  temperature: 0.1,
  num_predict: 100,  
  num_ctx: 512,       
  num_thread: 8,      
  top_k: 10,
  top_p: 0.5,
  repeat_penalty: 1.2,
}

      },
      {
        timeout: 300000
      }
    );

    console.log("✅ LLM Response received");
    return response.data.response;

  } catch (error) {
    console.error("❌ LLM Error:", error.message);
    throw error;
  }
}