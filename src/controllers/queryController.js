import { askRAG } from "../services/ragService.js";

export async function handleQuery(req, res) {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
      });
    }

    console.log("❓ Query received:", question);
    const answer = await askRAG(question);

    return res.json({
      success: true,
      question,
      answer,
    });
  } catch (error) {
    console.error("❌ Query Controller Error:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}