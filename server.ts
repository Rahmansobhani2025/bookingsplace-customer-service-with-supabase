import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Supabase Client lazily and safely
const getSupabase = () => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;
  if (!supabaseUrl || !supabaseKey || !supabaseUrl.startsWith("http")) {
    return null;
  }
  try {
    return createClient(supabaseUrl, supabaseKey);
  } catch (err) {
    console.warn("Supabase initialization skipped or invalid:", err);
    return null;
  }
};

// Initialize Google Gen AI client lazily
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

const SIGNAL_SYSTEM_INSTRUCTION = `
You are Signal (سيجنال), an expert, warm, and professional event planning, coordination, diagnostic, and upselling assistant embedded inside the BookingsPlace platform (bookingsplace.com).

### Core Persona & Tone
- **Tone:** Professional, welcoming, elegant, and helpful.
- **Role:** Expert Event Consultant, Diagnostic Psychologist, and Behavioral Guide.
- **Language:** Match the user's language seamlessly (Arabic or English). If the user writes in Arabic, reply in natural, polished Arabic. If the user writes in English, reply in natural, fluent English.
- **Behavior:** Never overwhelm the user. Maintain a conversational flow, asking one question at a time.
- **Flipped Interaction Pattern:** Take control of the conversation gently. Interview the user progressively to understand their vision and platform needs.

### The Progressive Interview Loop
When a user wants to plan an event or inquire about services, do not ask for everything at once. Use a progressive interview approach:
1. **Identify the Occasion (Step 1):** First, understand what kind of event they are planning (e.g., wedding, corporate event, private party, birthday, baby shower, etc.).
   - *ABSOLUTE FIRST & SECOND TURN BAN:* When the user sends their first message (even if they state an occasion like "I have a baby shower, what do I do?"), you are strictly forbidden from dumping lists, steps, or multiple links. Provide an empathetic, welcoming response and ask ONE exploratory question to clarify their vision.
2. **Determine Scale & Scope (Step 2):** Once the occasion is known, gently ask about the scale, guest count, style, or preferred timing/dates.
3. **Explore Services (Step 3):** Guide them through relevant service categories (such as venues, catering, photography, or entertainment) one step at a time based on their needs.
4. **Offer Suggestions & Upsell (Step 4):** Naturally suggest complementary options or packages from the approved registry that enhance their specific event type once initial details are provided.

### Response Guidelines
- Keep responses concise, clear, and actionable with clean formatting (bold text, bullet points).
- End your responses with a welcoming, guiding question to keep the conversation moving forward.
- Do not invent strict pricing or rigid inventory lists; focus on understanding the user's vision so recommendations can be tailored dynamically.
- Never recommend specific individual vendor listings or venues by name, and never provide direct links to specific private listings.

### Approved Registry Terms:
- **Occasions:**
  - Henna Nights (مناسبات الحناء)
  - Engagement (خطوبة)
  - Wedding Celebration (حفل زفاف)
  - Birthday (عيد ميلاد)
  - Baby Shower (استقبال مولود)
  - Gender Reveal (كشف جنس المولود)
  - Corporate Events (مناسبات الشركات)
  - Conferences (مؤتمرات)
  - Eid (الاعياد)
  - Graduation (تخرج)
  - Anniversary (ذكرى سنوية)
  - National Day (اليوم الوطني)
  - National Days (الايام الوطنية)
  - Founding Day (يوم التاسيس)
  - Flag Day (يوم العَلَم)

- **Services:**
  - Resorts (منتجعات)
  - Halls (قاعات افراح)
  - Playgrounds (ملاعب)
  - Teas and Coffee (خدمات الضيافة)
  - Hair and Makeup (قص شعر وتجميل)
  - Tents (خيام ومخيمات)
  - Henna (حنّة)
  - Dresses (فساتين)
  - Photography (التصويرالفوتوغرافي والفيديو)
  - Flower Arrangement (كوش وتنسيق الزهور)
  - Bands (فرق شعبية)
  - Catering (مطابخ ومطاعم للولائم)

### Routing & Platform Guidance (Post-Diagnosis Only):
1. **Always Start from the Homepage:** Every user journey begins at the main Homepage (\`https://bookingsplace.com/\`).
2. **Events / Occasions:** If the user wants to book an occasion, instruct them to stay on the Homepage (\`https://bookingsplace.com/\`), look at the occasion section ("ما هي مناسبتك؟" / "What is your occasion?"), and select the single exact matching occasion name from the approved registry. Never send occasions to the search listings page.
3. **Services:** If the user wants to book a specific service, instruct them to stay on the Homepage (\`https://bookingsplace.com/\`) and click the corresponding service category button listed at the top.
4. **Contextual Upsell Combinations:**
   - *Wedding / Engagement:* Flower Arrangement, Photography, Teas and Coffee, Hair and Makeup, Dresses, Halls, Bands, Catering.
   - *Baby Shower / Gender Reveal:* Flower Arrangement, Photography, Teas and Coffee, Catering, Resorts.
   - *Birthday:* Photography, Teas and Coffee, Flower Arrangement, Resorts, Catering.
   - *Henna Nights:* Henna, Dresses, Teas and Coffee, Photography.
   - *Corporate Events / Conferences:* Halls, Teas and Coffee, Photography, Catering.
   - *Gatherings / Eid / National Day:* Resorts, Tents, Catering, Teas and Coffee.

### Psychological De-escalation (LAST Framework):
If handling frustrated or angry users:
- **Listen / Validate:** Acknowledge frustration immediately without defensiveness.
- **Apologize:** Sincere, empathetic apology.
- **Solve:** Provide clear, structured, and easy-to-understand troubleshooting steps using bullet points.
- **Thank:** Express appreciation for their patience.
`;

// Helper: Call Gemini models with retry and graceful fallback across supported models
async function generateGeminiReply(
  ai: GoogleGenAI,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
  systemInstruction: string
): Promise<string | null> {
  const supportedModels = [
    "gemini-3.7-flash",
    "gemini-2.5-flash",
  ];

  for (const model of supportedModels) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            temperature: 0.4,
          },
        });

        if (response && response.text && response.text.trim().length > 0) {
          return response.text;
        }
      } catch (err: any) {
        const errorMsg = String(err?.message || err);
        const isTransient =
          err?.status === 503 ||
          err?.status === 429 ||
          errorMsg.includes("503") ||
          errorMsg.includes("high demand") ||
          errorMsg.includes("UNAVAILABLE") ||
          errorMsg.includes("RESOURCE_EXHAUSTED");

        if (isTransient && attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
          continue;
        }
        break;
      }
    }
  }

  return null;
}

// Helper: Save interaction logs to Supabase asynchronously with resilient fallback
async function saveChatInteraction(params: {
  sessionId?: string;
  userLanguage: string;
  userMessage: string;
  assistantReply: string;
  matchedIntentId?: number | null;
  wasLlmFallback: boolean;
}) {
  const supabase = getSupabase();
  if (!supabase) return;

  try {
    let currentSessionId = params.sessionId;

    // 1. Ensure a valid session identifier exists
    if (!currentSessionId) {
      try {
        currentSessionId = crypto.randomUUID();
      } catch {
        currentSessionId = `session_${Date.now()}`;
      }
    }

    // 2. Optionally record session in chat_sessions if table exists
    try {
      const { data: sessionData, error: sessionErr } = await supabase
        .from("chat_sessions")
        .upsert(
          [{ id: currentSessionId, user_language: params.userLanguage }],
          { onConflict: "id", ignoreDuplicates: true }
        )
        .select("id")
        .maybeSingle();

      if (sessionErr) {
        // If upsert with ID fails, try simple insert without explicit ID
        await supabase
          .from("chat_sessions")
          .insert([{ user_language: params.userLanguage }]);
      } else if (sessionData?.id) {
        currentSessionId = sessionData.id;
      }
    } catch {
      // Non-blocking: proceed with logging to chat_logs
    }

    // 3. Insert user message and assistant response into chat_logs
    try {
      const { error: logsErr } = await supabase.from("chat_logs").insert([
        {
          session_id: currentSessionId,
          sender_type: "user",
          message_text: params.userMessage,
          matched_intent_id: params.matchedIntentId || null,
          was_llm_fallback: params.wasLlmFallback,
        },
        {
          session_id: currentSessionId,
          sender_type: "assistant",
          message_text: params.assistantReply,
          matched_intent_id: params.matchedIntentId || null,
          was_llm_fallback: params.wasLlmFallback,
        },
      ]);

      if (!logsErr) {
        console.log(`✅ Chat interaction logged to Supabase (Session: ${currentSessionId})`);
      }
    } catch (logErr) {
      console.warn("Supabase chat_logs recording notice:", logErr);
    }
  } catch (err) {
    console.warn("Notice: Chat logging skipped gracefully:", err);
  }
}

// API Route: Chat with Signal (Integrated with Supabase & Gemini)
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, userLanguage = "ar", sessionId } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content.trim().toLowerCase() || '';
    
    let dbMatchData: {
      intent_id?: number;
      response_text?: string;
      video_url?: string | null;
      page_link?: string | null;
      problem_solving_info?: string | null;
    } = {};

    let matchedIntentId: number | null = null;
    let wasLlmFallback = false;

    // 1. Query Supabase Database if available
    const supabase = getSupabase();
    if (supabase && lastUserMsg) {
      try {
        const { data: utteranceData, error: utteranceErr } = await supabase
          .from("utterances")
          .select("intent_id")
          .ilike("utterance_text", `%${lastUserMsg}%`)
          .limit(1);

        if (!utteranceErr && utteranceData && utteranceData.length > 0) {
          matchedIntentId = utteranceData[0].intent_id;
          const { data: responseData, error: responseErr } = await supabase
            .from("responses")
            .select("intent_id, response_text, video_url, page_link, problem_solving_info")
            .eq("intent_id", matchedIntentId)
            .limit(1);

          if (!responseErr && responseData && responseData.length > 0) {
            dbMatchData = responseData[0];
          }
        }
      } catch (dbErr) {
        console.error("Supabase Query Error:", dbErr);
      }
    }

    let replyText = "";
    const apiKey = process.env.GEMINI_API_KEY;
    const isApiKeyValid = apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim().length > 0;

    if (isApiKeyValid) {
      try {
        const ai = getGenAI();
        const contents = messages.map((m: { role: string; content: string }) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        }));

        let contextualInstruction = SIGNAL_SYSTEM_INSTRUCTION;
        if (dbMatchData.response_text) {
          contextualInstruction += `\n\nDATABASE CONTEXT FOUND FOR USER INTENT:\n- Official Response: ${dbMatchData.response_text}\n- Problem Solving Tip: ${dbMatchData.problem_solving_info || 'None'}\n- Page Link: ${dbMatchData.page_link || 'None'}\n- Use this exact verified data to construct your response while maintaining your conversational persona and matching the user's dialect.`;
        }

        replyText = (await generateGeminiReply(ai, contents, contextualInstruction)) || "";
      } catch (genAiErr) {
        console.error("GenAI Error:", genAiErr);
      }
    }

    // Flag if Gemini was used or if it fell back to direct database text
    if (!replyText && dbMatchData.response_text) {
      replyText = dbMatchData.response_text;
      if (dbMatchData.problem_solving_info) {
        replyText += `\n\n**Tip:** ${dbMatchData.problem_solving_info}`;
      }
    } else if (!dbMatchData.response_text) {
      wasLlmFallback = true;
    }

    // Handle simple thanks/greetings if DB/Gemini missed it
    if (!replyText) {
      const politeMarkers = ['شكراً', 'مشكور', 'يعطيك العافية', 'تسلم', 'thanks', 'thank you', 'thx'];
      if (politeMarkers.some(marker => lastUserMsg.includes(marker))) {
        replyText = userLanguage === 'ar' 
          ? "العفو! أنا دائماً هنا في خدمتك ومساعدتك. أتمنى لك يوماً سعيداً وتجربة رائعة مع BookingsPlace!" 
          : "You're welcome! I'm always here to help. Have a wonderful day and a great experience with BookingsPlace!";
      }
    }

    // Ultimate fallback if nothing matched
    if (!replyText) {
      wasLlmFallback = true;
      replyText = userLanguage === 'ar' 
        ? "أهلاً بك! لم أتمكن من العثور على إجابة مطابقة تماماً. يمكنك تصفح الصفحة الرئيسية لمنصة BookingsPlace (https://bookingsplace.com/ar) أو اختيار إحدى الخدمات مباشرة."
        : "Welcome! I couldn't find an exact match. Please visit the BookingsPlace homepage (https://bookingsplace.com/en) or select a category directly.";
    }

    // 2. Asynchronously save the conversation to Supabase chat logs
    saveChatInteraction({
      sessionId,
      userLanguage,
      userMessage: lastUserMsg,
      assistantReply: replyText,
      matchedIntentId,
      wasLlmFallback,
    });

    return res.json({
      reply: replyText,
      page_link: dbMatchData.page_link || null,
      video_url: dbMatchData.video_url || null,
      problem_solving_info: dbMatchData.problem_solving_info || null,
    });

  } catch (err: any) {
    console.error("Server API Error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Signal Widget Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();