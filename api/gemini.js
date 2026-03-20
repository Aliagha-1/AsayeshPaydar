import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
  console.error("❌ کلید API پیدا نشد!");
}

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

export default async function handler(req, res) {
  // فقط POST قبول کن
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { message, context } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    // پرامپت ساده بدون اطلاعات Firebase (چون نمی‌توانیم به دیتابیس دسترسی داشته باشیم)
    const prompt = `
شما یک دستیار هوشمند برای شرکت "آسایش پایدار" هستید.

قوانین مهم:
- به زبان فارسی دری صحبت کن
- پاسخ‌ها را خیلی کوتاه و مفید بده (حداکثر 3-4 خط)
- اگر اطلاعات کافی نداری بگو: "با شماره ۰۷۹۱۴۰۰۴۲۴ تماس بگیرید"
- می‌توانی محصولات و خدمات را پیشنهاد بدهی
اگر اطلاعات نداشتی هم نگو نمیدونم و یا ی معلومات ندارم و زود شماره رو بدی بجاش از معلومات خودت پاسخ بده بر اساس سوال و از محصولات هم دیتا ما هم براش بگو و تبلیغات کن و در قدم بعدی شماره رو بده 
و همیشه تا میتونی جواب هات ترکیبی باشه دیتای خودت معلومات ما و تبلیغات
اطلاعات تماس:
- تلفن: ۰۷۹۱۴۰۰۴۲۴ و ۰۷۷۷۹۵۰۷۳۸
- واتساپ: ۰۷۷۷۹۵۰۷۳۸
- آدرس: بامیان، مرکز شهر، پشت میدان

سوال کاربر: ${message}
`;

    const result = await model.generateContent({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { 
        maxOutputTokens: 200, 
        temperature: 0.7 
      }
    });
    
    const response = await result.response;
    const text = response.text();
    
    res.status(200).json({ reply: text });
  } catch (error) {
    console.error("❌ خطای Gemini:", error);
    res.status(500).json({ error: error.message });
  }
}