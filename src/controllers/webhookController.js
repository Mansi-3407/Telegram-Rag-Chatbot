import { askRAG } from "../services/ragService.js";
import { formatWhatsAppMessage } from "../utils/formatWhatsapp.js";
import { sendWhatsAppMessage } from "../services/whatsappService.js";

export function verifyWebhook(req, res) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;

  if (mode && token === VERIFY_TOKEN) {
    console.log("✅ WhatsApp webhook verified");
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
}

export async function handleWebhook(req, res) {
  try {
    const entry = req.body.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const message = value?.messages?.[0];

    if (!message) {
      return res.sendStatus(200);
    }

    const userText = message.text?.body;
    const userPhone = message.from;

    console.log(`📩 Message from ${userPhone}: ${userText}`);

    // Send to RAG
    const answer = await askRAG(userText);

    // Format for WhatsApp
    const formatted = formatWhatsAppMessage(answer);

    // Send reply
    await sendWhatsAppMessage(userPhone, formatted);

    return res.sendStatus(200);
  } catch (error) {
    console.error("❌ Webhook Error:", error.message);
    return res.sendStatus(500);
  }
}