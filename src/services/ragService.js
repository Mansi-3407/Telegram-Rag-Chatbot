import { getEmbedding, generateChatResponse } from "../config/ollama.js";
import { searchSimilar } from "./vectorService.js";

function buildPrompt(question, context) {
  return `Context: ${context}

Q: ${question}
A:`;
}

export async function askRAG(question) {
  try {
    if (!question) throw new Error("Question is required");

    console.log("🔍 Getting embedding for:", question);
    const queryEmbedding = await getEmbedding(question);

    console.log("📚 Searching similar chunks...");
    const results = await searchSimilar(queryEmbedding, 3);

    console.log(`📊 Found ${results.length} results`);

    if (!results.length) {
      return "❌ This information is not available. Please contact administration.";
    }

    // ✅ FIXED: was r.distance (undefined), now correctly using r.score
    results.forEach((r, i) => {
      console.log(`📄 Chunk ${i + 1} (score: ${r.score}):`, r.text?.slice(0, 150));
    });

    // ✅ FIXED: ChromaDB uses L2 (Euclidean) distance — scores are in hundreds NOT 0-1
    // Lower score = more similar. Use top results by sorting, no hard cutoff.
    // Sort by score ascending (best match first)
    const sorted = results
      .filter(r => r.score !== undefined)
      .sort((a, b) => a.score - b.score);

    // Take best 2 results only — less context = faster LLM response
    const relevantResults = sorted.slice(0, 2);

    console.log(`✅ Relevant chunks after filtering: ${relevantResults.length}`);
    relevantResults.forEach((r, i) => {
      console.log(`🏆 Best chunk ${i + 1} (score: ${r.score.toFixed(2)}):`, r.text?.slice(0, 100));
    });

    if (!relevantResults.length) {
      return "❌ This information is not available in my knowledge base. Please contact administration.";
    }

    // Context: 500 chars max — keep it small so llama3 responds fast on CPU
    const context = relevantResults
      .map(r => r.text)
      .join("\n")
      .slice(0, 500);

    const prompt = buildPrompt(question, context);

    console.log("🤖 Sending to LLM...");
    const answer = await generateChatResponse(prompt);
    console.log("✅ Answer:", answer.slice(0, 150));

    return answer.trim();

  } catch (error) {
    console.error("❌ RAG Error:", error.message);
    throw error;
  }
}
