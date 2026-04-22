import express from "express";
import dotenv from "dotenv";
import cors from "cors";

// Routes
import ingestRoutes from "./routes/ingestRoutes.js";
import queryRoutes from "./routes/queryRoutes.js";
import webhookRoutes from "./routes/webhookRoutes.js";

// Telegram Bot (just import it!)
import "./services/telegramService.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/", (req, res) => {
  res.json({
    status: "OK",
    message: "RAG WhatsApp Bot Server is running 🚀",
  });
});

// Routes
app.use("/api/ingest", ingestRoutes);
app.use("/api/query", queryRoutes);
app.use("/webhook", webhookRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});