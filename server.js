import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "12mb" }));
app.use(express.static(path.join(__dirname, "public")));

const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || "gpt-5.5";
const client = apiKey ? new OpenAI({ apiKey }) : null;

app.get("/api/status", (_req, res) => {
  res.json({ configured: Boolean(client), model: client ? model : null });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!client) return res.status(503).json({ error: "أضف مفتاح OpenAI API في ملف .env أولاً." });
    const messages = Array.isArray(req.body.messages) ? req.body.messages.slice(-16) : [];
    if (!messages.length) return res.status(400).json({ error: "اكتب رسالة أولاً." });

    const input = messages.map((m) => {
      const role = m.role === "assistant" ? "assistant" : "user";
      const content = [];
      if (m.text) content.push({ type: role === "user" ? "input_text" : "output_text", text: String(m.text).slice(0, 12000) });
      if (role === "user" && typeof m.image === "string" && m.image.startsWith("data:image/")) {
        content.push({ type: "input_image", image_url: m.image, detail: "auto" });
      }
      return { role, content: content.length ? content : [{ type: role === "user" ? "input_text" : "output_text", text: "" }] };
    });

    const response = await client.responses.create({
      model,
      instructions: "أنت مطحس، مساعد شخصي ذكي وودود. أجب باللغة العربية ما لم يطلب المستخدم غير ذلك. كن واضحاً ومفيداً، واشرح خطوات الحل الدراسي بدلاً من إعطاء إجابات مبهمة. لا تدّع تنفيذ أفعال لم تنفذها.",
      input
    });
    res.json({ reply: response.output_text || "لم أتمكن من صياغة رد. جرّب مرة أخرى." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "تعذر إكمال الطلب. تحقق من المفتاح والاتصال وإعدادات الحساب." });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`مطحس يعمل على http://localhost:${port}`));
