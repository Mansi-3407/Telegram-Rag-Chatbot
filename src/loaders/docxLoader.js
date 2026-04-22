import fs from "fs";
import mammoth from "mammoth";

// Extract text from DOCX file
export async function extractDocxText(filePath) {
  try {
    const buffer = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ buffer });
    return result.value || "";
  } catch (error) {
    console.error("❌ DOCX Loader Error:", error.message);
    return "";
  }
}