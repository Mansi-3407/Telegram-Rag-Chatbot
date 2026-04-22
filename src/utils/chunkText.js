export function smartChunkText(text, options = {}) {
  const {
    chunkSize = 500,
    overlap = 100,
  } = options;

  if (!text) return [];

  // ✅ Better cleaning
  const cleanedText = text
    .replace(/\r/g, "")
    .replace(/[^\x00-\x7F]/g, " ") // ✅ Remove non-ASCII (tables, symbols)
    .replace(/\s+/g, " ")
    .trim();

  const paragraphs = cleanedText
    .split(/\n+/)
    .filter(p => p.trim().length > 0);

  const chunks = [];
  let currentChunk = "";

  for (let para of paragraphs) {
    // ✅ If single para is already too big, split it
    if (para.length > chunkSize) {
      if (currentChunk.trim()) chunks.push(currentChunk.trim());
      currentChunk = "";
      
      // Split large para into smaller pieces
      for (let j = 0; j < para.length; j += chunkSize - overlap) {
        chunks.push(para.slice(j, j + chunkSize));
      }
      continue;
    }

    if ((currentChunk + para).length < chunkSize) {
      currentChunk += para + "\n";
    } else {
      if (currentChunk.trim()) chunks.push(currentChunk.trim());
      currentChunk = currentChunk.slice(-overlap) + para + "\n";
    }
  }

  if (currentChunk.trim()) chunks.push(currentChunk.trim());

  return chunks;
}

export function isValidChunk(chunk) {
  if (!chunk) return false;
  if (chunk.length < 50) return false;
  const wordCount = chunk.trim().split(/\s+/).length;
  if (wordCount < 5) return false;
  return true;
}