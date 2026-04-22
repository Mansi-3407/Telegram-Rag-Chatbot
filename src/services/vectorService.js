import { addDocuments, queryDocuments } from "../db/chromaClient.js";

export async function storeDocuments({ chunks = [], embeddings = [], source = "unknown" }) {
  try {
    if (chunks.length !== embeddings.length) {
      throw new Error("Chunks and embeddings length mismatch");
    }

    const ids = chunks.map((_, i) => `${source}-${Date.now()}-${i}`);
    const metadatas = chunks.map(() => ({
      source,
      timestamp: new Date().toISOString(),
    }));

    await addDocuments({
      ids,
      embeddings,
      documents: chunks,
      metadatas,
    });

    console.log(`✅ Stored ${chunks.length} chunks from ${source}`);
  } catch (error) {
    console.error("❌ Store Documents Error:", error.message);
    throw error;
  }
}

export async function searchSimilar(queryEmbedding, limit = 5) {
  try {
    const result = await queryDocuments(queryEmbedding, limit);

    const documents = result.documents?.[0] || [];
    const metadatas = result.metadatas?.[0] || [];
    const distances = result.distances?.[0] || [];

    // ✅ Debug log to verify distances are coming correctly
    console.log("🔍 Raw distances from ChromaDB:", distances);

    // ✅ FIXED: returning 'score' consistently (was causing r.distance = undefined in ragService)
    return documents.map((doc, index) => ({
      text: doc,
      metadata: metadatas[index],
      score: distances[index] ?? 999, // 999 = treat as irrelevant if missing
    }));

  } catch (error) {
    console.error("❌ Search Error:", error.message);
    throw error;
  }
}
