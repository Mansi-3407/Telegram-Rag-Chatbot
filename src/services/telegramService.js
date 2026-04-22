import { createRequire } from "module";
import dotenv from "dotenv";
import { askRAG } from "./ragService.js";
import { formatWhatsAppMessage } from "../utils/formatWhatsapp.js";

dotenv.config();

const require = createRequire(import.meta.url);
const TelegramBot = require("node-telegram-bot-api");

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const bot = new TelegramBot(TOKEN, { polling: true });

console.log("🤖 Telegram Bot is running...");

// ✅ Greeting keywords
const GREETINGS = [
  "hi", "hello", "hey", "hlo", "hii", "hola",
  "sup", "good morning", "good evening", "good afternoon",
  "namaste", "namaskar", "greetings"
];

// ✅ Out of scope keywords
const OUT_OF_SCOPE = [
  "movie", "cricket", "weather", "news",
  "joke", "game", "sport", "music", "song"
];

// ✅ Helper functions
function isGreeting(message) {
  const msg = message.toLowerCase().trim();
  // Exact match or very short greeting
  return GREETINGS.some(g => msg === g || msg === g + "!" || msg === g + ".");
}

function isOutOfScope(message) {
  const msg = message.toLowerCase().trim();
  return OUT_OF_SCOPE.some(k => msg.includes(k));
}

function isTooShort(message) {
  const wordCount = message.trim().split(/\s+/).length;
  return message.trim().length < 5 || wordCount < 2;
}

// ✅ Handle incoming messages
bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const userText = msg.text?.trim();

  // Ignore non-text messages
  if (!userText) return;

  console.log(`📩 Message from ${chatId}: ${userText}`);

  // ✅ Handle /start command
  if (userText.startsWith("/start")) {
    return bot.sendMessage(
      chatId,
      `👋 Hello! I am your University Assistant Bot.\n\n` +
      `Ask me anything about:\n` +
      `• 📅 Timetables\n` +
      `• 📢 Notices\n` +
      `• 🏫 University Info\n` +
      `• 🎉 Holiday List\n\n` +
      `Type your question and I will help you! 😊`
    );
  }

  // ✅ Handle greetings - Don't send to RAG!
  if (isGreeting(userText)) {
    return bot.sendMessage(
      chatId,
      `👋 Hello! How can I help you today?\n\n` +
      `You can ask me about AKS University\n` +
      `What would you like to know? 😊`
    );
  }

  // ✅ Handle too short messages
  if (isTooShort(userText)) {
    return bot.sendMessage(
      chatId,
      `🤔 Please ask a more specific question!\n\n` +
      `Examples:\n` +
      `• "What is the timetable for 2nd year CSE?"\n` +
      `• "Which holidays are in January 2026?"\n` +
      `• "What are the notices for this month?"`
    );
  }

  // ✅ Handle out of scope questions
  if (isOutOfScope(userText)) {
    return bot.sendMessage(
      chatId,
      `❌ Sorry, I can only answer questions related to AKS University.\n\n` +
      `Ask me about:\n` +
      `• 📅 Timetables\n` +
      `• 📢 Notices\n` +
      `• 🏫 University Info\n` +
      `• 🎉 Holiday List`
    );
  }

  try {
    // ✅ Show typing indicator
    bot.sendChatAction(chatId, "typing");

    console.log("🔍 Sending to RAG:", userText);

    // ✅ Send to RAG
    const answer = await askRAG(userText);

    // ✅ Format response
    const formatted = formatWhatsAppMessage(answer);

    // ✅ Send reply
    await bot.sendMessage(chatId, formatted);

  } catch (error) {
    console.error("❌ Telegram Bot Error:", error.message);
    await bot.sendMessage(
      chatId,
      `⚠️ Sorry, something went wrong. Please try again.`
    );
  }
});

export default bot;