import { getEmbedding } from "../config/ollama.js";

export async function generateEmbedding(text) {
  if (!text) return null;
  try {
    return await getEmbedding(text);
  } catch (error) {
    console.error("❌ Error generating embedding:", error.message);
    throw error;
  }
}


export async function generateEmbeddingsBatch(chunks) {
  const embeddings = [];
  
  console.log(`🔄 Generating embeddings for ${chunks.length} chunks...`);

  for (let i = 0; i < chunks.length; i++) {
    try {
      console.log(`⚙️ Embedding chunk ${i + 1}/${chunks.length}`);

      // ✅ Clean chunk before sending
      const cleanChunk = chunks[i]
        .replace(/[^\x00-\x7F]/g, "") // Remove non-ASCII
        .replace(/\s+/g, " ")         // Normalize spaces
        .trim()
        .slice(0, 800);               // ✅ Hard limit 800 chars

      if (!cleanChunk || cleanChunk.length < 10) {
        console.log(`⏭️ Skipping chunk ${i + 1} - empty after cleaning`);
        continue;
      }

      const embedding = await getEmbedding(cleanChunk);
      embeddings.push(embedding);

      // ✅ Small delay to avoid overwhelming Ollama
      await new Promise(resolve => setTimeout(resolve, 300));

    } catch (err) {
      console.error(`❌ Failed chunk ${i + 1}:`, err.message);
      continue; // ✅ Skip bad chunk, don't crash everything
    }
  }

  console.log(`✅ Generated ${embeddings.length} embeddings`);
  return embeddings;
}
