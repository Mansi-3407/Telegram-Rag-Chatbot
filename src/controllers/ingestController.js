import fs from "fs";
import path from "path";
import { deleteCollection, createCollection } from "../db/chromaClient.js";
import { smartChunkText, isValidChunk } from "../utils/chunkText.js";
import { getEmbedding } from "../config/ollama.js"; // ✅ Direct one-by-one embedding
import { storeDocuments } from "../services/vectorService.js";
import { extractPDFText } from "../loaders/pdfLoader.js";
import { extractDocxText } from "../loaders/docxLoader.js";
import { extractExcelText } from "../loaders/excelLoader.js";

const DATA_DIR = path.resolve("src/data/documents");

// ✅ Get all files recursively
function getAllFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      results = results.concat(getAllFiles(filePath));
    } else {
      results.push(filePath);
    }
  });
  return results;
}

// ✅ Extract text based on file type
async function extractText(filePath) {
  if (filePath.endsWith(".pdf")) return await extractPDFText(filePath);
  if (filePath.endsWith(".docx")) return await extractDocxText(filePath);
  if (filePath.endsWith(".xlsx")) return await extractExcelText(filePath);
  return "";
}

// ✅ Clean a single chunk before embedding
function cleanChunk(chunk) {
  return chunk
    .replace(/[^\x00-\x7F]/g, " ") // Remove non-ASCII characters
    .replace(/\s+/g, " ")           // Normalize whitespace
    .trim()
    .slice(0, 800);                  // Hard limit 800 chars
}

// ✅ Delay helper
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function rebuildVectors(req, res) {
  try {
    console.log("🚀 Starting ingestion pipeline...");

    // 1. Reset DB
    await deleteCollection();
    await createCollection();

    // 2. Read files
    const files = getAllFiles(DATA_DIR);
    console.log(`📂 Found ${files.length} files`);

    let totalChunksStored = 0;
    let totalFilesProcessed = 0;
    let totalFilesFailed = 0;

    for (const file of files) {
      console.log(`\n📄 Processing: ${file}`);

      try {
        // 3. Extract text from file
        const rawText = await extractText(file);

        if (!rawText || rawText.trim().length === 0) {
          console.log("⚠️ No text found, skipping...");
          continue;
        }

        console.log(`📝 Extracted text length: ${rawText.length} characters`);

        // 4. Chunk text
        const chunks = smartChunkText(rawText);
        console.log(`📦 Total chunks created: ${chunks.length}`);

        // 5. Filter bad chunks
        const validChunks = chunks.filter(isValidChunk);
        console.log(`✅ Valid chunks after filtering: ${validChunks.length}`);

        if (validChunks.length === 0) {
          console.log("⚠️ No valid chunks found, skipping...");
          continue;
        }

        // 6. Generate embeddings ONE BY ONE
        const successfulChunks = [];
        const successfulEmbeddings = [];

        for (let i = 0; i < validChunks.length; i++) {
          try {
            console.log(`⚙️ Embedding chunk ${i + 1}/${validChunks.length}...`);

            // Clean chunk before embedding
            const cleaned = cleanChunk(validChunks[i]);

            // Skip if too short after cleaning
            if (!cleaned || cleaned.length < 10) {
              console.log(`⏭️ Skipping chunk ${i + 1} - too short after cleaning`);
              continue;
            }

            // Generate embedding
            const embedding = await getEmbedding(cleaned);

            // Validate embedding
            if (!embedding || !Array.isArray(embedding) || embedding.length === 0) {
              console.log(`⏭️ Skipping chunk ${i + 1} - invalid embedding returned`);
              continue;
            }

            // ✅ Store successful chunk and embedding together
            successfulChunks.push(cleaned);
            successfulEmbeddings.push(embedding);

            console.log(`✅ Chunk ${i + 1} embedded successfully`);

            // ✅ Delay to avoid overwhelming Ollama
            await delay(300);

          } catch (chunkError) {
            console.error(`❌ Failed to embed chunk ${i + 1}:`, chunkError.message);
            continue; // ✅ Skip failed chunk, don't stop everything
          }
        }

        // 7. Check if we have anything to store
        if (successfulChunks.length === 0) {
          console.log("⚠️ No chunks embedded successfully, skipping file...");
          totalFilesFailed++;
          continue;
        }

        // 8. Verify lengths match before storing
        if (successfulChunks.length !== successfulEmbeddings.length) {
          console.error("❌ Chunks and embeddings length mismatch, skipping file...");
          totalFilesFailed++;
          continue;
        }

        // 9. Store in vector DB
        await storeDocuments({
          chunks: successfulChunks,
          embeddings: successfulEmbeddings,
          source: path.basename(file),
        });

        totalChunksStored += successfulChunks.length;
        totalFilesProcessed++;

        console.log(`✅ Stored ${successfulChunks.length} chunks from ${path.basename(file)}`);

      } catch (fileError) {
        console.error(`❌ Failed to process file ${path.basename(file)}:`, fileError.message);
        totalFilesFailed++;
        continue; // ✅ Skip failed file, process next one
      }
    }

    // 10. Done!
    console.log("\n🎉 Ingestion completed!");
    console.log(`📊 Summary:`);
    console.log(`   ✅ Files processed: ${totalFilesProcessed}`);
    console.log(`   ❌ Files failed: ${totalFilesFailed}`);
    console.log(`   📦 Total chunks stored: ${totalChunksStored}`);

    res.json({
      success: true,
      message: "Vector database rebuilt successfully",
      summary: {
        filesProcessed: totalFilesProcessed,
        filesFailed: totalFilesFailed,
        chunksStored: totalChunksStored,
      }
    });

  } catch (error) {
    console.error("❌ Ingestion Error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}