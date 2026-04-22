// Format LLM output for WhatsApp
export function formatWhatsAppMessage(text) {
  if (!text) return "";

  let formatted = text;

  // Remove weird spacing
  formatted = formatted.replace(/\r/g, "");

  // Normalize multiple new lines
  formatted = formatted.replace(/\n{3,}/g, "\n\n");

  // Convert markdown headers to WhatsApp bold
  formatted = formatted.replace(/#{1,6}\s?/g, "*");

  // Convert bullet styles to WhatsApp bullets
  formatted = formatted.replace(/^\s*[-•]\s/gm, "• ");

  // Normalize bold markdown
  formatted = formatted.replace(/\*\*/g, "*");

  // Trim
  formatted = formatted.trim();

  // WhatsApp message length limit
  const MAX_LENGTH = 3800;
  if (formatted.length > MAX_LENGTH) {
    formatted = formatted.slice(0, MAX_LENGTH) + "\n\n... (truncated)";
  }

  return formatted;
}