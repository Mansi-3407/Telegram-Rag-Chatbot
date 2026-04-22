import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const CHROMA_URL = process.env.CHROMA_URL || "http://localhost:8000";
const TENANT = "default_tenant";
const DATABASE = "default_database";
const COLLECTION_NAME = "university_docs";
const BASE_URL = `${CHROMA_URL}/api/v2/tenants/${TENANT}/databases/${DATABASE}`;

// Get collection ID
async function getCollectionId() {
  try {
    const response = await axios.get(
      `${BASE_URL}/collections/${COLLECTION_NAME}`
    );
    return response.data.id;
  } catch (error) {
    console.error("❌ Get Collection ID Error:", error.message);
    throw error;
  }
}

// Create collection
export async function createCollection() {
  try {
    await axios.post(`${BASE_URL}/collections`, {
      name: COLLECTION_NAME,
    });
    console.log("✅ Collection created");
  } catch (error) {
    if (error.response?.status === 409) {
      console.log("ℹ️ Collection already exists");
    } else {
      console.error("❌ Create Collection Error:", error.response?.data || error.message);
      throw error;
    }
  }
}

// Delete collection
export async function deleteCollection() {
  try {
    await axios.delete(
      `${BASE_URL}/collections/${COLLECTION_NAME}`
    );
    console.log("🗑 Collection deleted");
  } catch (error) {
    if (error.response?.status === 404) {
      console.log("ℹ️ Collection not found");
    } else {
      console.error("❌ Delete Collection Error:", error.response?.data || error.message);
      throw error;
    }
  }
}

// Add documents
export async function addDocuments({ ids, embeddings, documents, metadatas }) {
  try {
    // Get collection ID first
    const collectionId = await getCollectionId();
    console.log("📦 Collection ID:", collectionId);

    await axios.post(
      `${BASE_URL}/collections/${collectionId}/add`,
      {
        ids,
        embeddings,
        documents,
        metadatas,
      }
    );
    console.log(`✅ Added ${ids.length} documents`);
  } catch (error) {
    console.error("❌ Add Documents Error:", error.response?.data || error.message);
    throw error;
  }
}

// Query documents
// Query documents
export async function queryDocuments(queryEmbedding, nResults = 5) {
  try {
    // Get collection ID first
    const collectionId = await getCollectionId();
    console.log("🔍 Querying collection:", collectionId);

    const response = await axios.post(
      `${BASE_URL}/collections/${collectionId}/query`,
      {
        query_embeddings: [queryEmbedding],
        n_results: nResults,
      }
    );
    return response.data;
  } catch (error) {
    console.error("❌ Query Error:", error.response?.data || error.message);
    throw error;
  }
}