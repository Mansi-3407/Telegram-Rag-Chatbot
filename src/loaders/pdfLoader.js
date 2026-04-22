import fs from "fs";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse");

// Extract text from PDF file
export async function extractPDFText(filePath) {
  try {
    const buffer = fs.readFileSync(filePath);
    const data = await pdf(buffer);
    return data.text || "";
  } catch (error) {
    console.error("❌ PDF Loader Error:", error.message);
    return "";
  }
}