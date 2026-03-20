import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';

// ========== گرفتن اطلاعات از Firebase ==========
const getFirebaseData = async () => {
  try {
    const data = {
      products: [],
      projects: [],
      services: [],
      systems: []
    };

    try {
      const productsSnap = await getDocs(collection(db, 'products'));
      data.products = productsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).slice(0, 15);
    } catch (e) { console.log('خطا در دریافت محصولات'); }

    try {
      const projectsSnap = await getDocs(collection(db, 'projects'));
      data.projects = projectsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).slice(0, 5);
    } catch (e) { console.log('خطا در دریافت پروژه‌ها'); }

    try {
      const servicesSnap = await getDocs(collection(db, 'services'));
      data.services = servicesSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).slice(0, 5);
    } catch (e) { console.log('خطا در دریافت خدمات'); }

    try {
      const systemsSnap = await getDocs(collection(db, 'systems'));
      data.systems = systemsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).slice(0, 5);
    } catch (e) { console.log('خطا در دریافت سیستم‌ها'); }

    return data;
  } catch (error) {
    console.error('خطا کلی:', error);
    return { products: [], projects: [], services: [], systems: [] };
  }
};

// ========== ساخت پرامپت با اطلاعات Firebase ==========
const buildPrompt = (data, userMessage) => {
  let prompt = `شما یک دستیار هوشمند برای شرکت "آسایش پایدار" هستید که در زمینه فروش و نصب سیستم‌های خورشیدی در بامیان فعالیت می‌کند.

قوانین مهم:
- به زبان فارسی دری صحبت کن
- پاسخ‌ها را خیلی کوتاه و مفید بده (حداکثر 3-4 خط)
- فقط بر اساس اطلاعات زیر جواب بده
- اگر اطلاعات کافی نداری بگو: "با شماره ۰۷۹۱۴۰۰۴۲۴ تماس بگیرید"
- می‌توانی محصولات و خدمات را پیشنهاد بدهی
اگر اطلاعات نداشتی هم نگو نمیدونم و یا ی معلومات ندارم و زود شماره رو بدی بجاش از معلومات خودت پاسخ بده بر اساس سوال و از محصولات هم دیتا ما هم براش بگو و تبلیغات کن و در قدم بعدی شماره رو بده 
و همیشه تا میتونی جواب هات ترکیبی باشه دیتای خودت معلومات ما و تبلیغات
اطلاعات محصولات:\n`;

  data.products.forEach(p => {
    prompt += `- ${p.name || 'نامشخص'}`;
    if (p.price) prompt += ` (${p.price.toLocaleString()} افغانی)`;
    if (p.type === 'solar' && p.power) prompt += ` - ${p.power} وات`;
    if (p.type === 'battery' && p.capacity) prompt += ` - ${p.capacity} آمپر`;
    if (p.type === 'pump' && p.flowRate) prompt += ` - دبی ${p.flowRate} لیتر/ثانیه`;
    prompt += '\n';
  });

  prompt += '\nاطلاعات پروژه‌ها:\n';
  data.projects.forEach(p => {
    prompt += `- ${p.name || 'نامشخص'}`;
    if (p.location) prompt += ` در ${p.location}`;
    if (p.power) prompt += ` (${p.power})`;
    prompt += '\n';
  });

  prompt += '\nاطلاعات خدمات:\n';
  data.services.forEach(s => {
    prompt += `- ${s.title || 'نامشخص'}`;
    if (s.price) prompt += ` (${s.price.toLocaleString()} افغانی)`;
    prompt += '\n';
  });

  prompt += '\nاطلاعات سیستم‌ها:\n';
  data.systems.forEach(s => {
    prompt += `- ${s.name || 'نامشخص'}`;
    if (s.price) prompt += ` (${s.price.toLocaleString()} افغانی)`;
    if (s.power) prompt += ` - ${s.power}`;
    prompt += '\n';
  });

  prompt += '\nاطلاعات تماس:\n';
  prompt += '- تلفن: ۰۷۹۱۴۰۰۴۲۴ و ۰۷۷۷۹۵۰۷۳۸\n';
  prompt += '- واتساپ: ۰۷۷۷۹۵۰۷۳۸\n';
  prompt += '- آدرس: بامیان، مرکز شهر، پشت میدان\n\n';
  prompt += `سوال کاربر: ${userMessage}\n\nپاسخ:`;

  return prompt;
};

// ========== تابع اصلی چت ==========
export const chatWithGemini = async (userMessage) => {
  try {
    console.log("📤 ارسال به Proxy:", userMessage);
    
    // گرفتن اطلاعات از Firebase
    const firebaseData = await getFirebaseData();
    const prompt = buildPrompt(firebaseData, userMessage);
    
    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: prompt })
    });

    const data = await response.json();
    
    if (!response.ok) {
      console.error('Proxy Error:', data.error);
      return "متأسفم. لطفاً با شماره ۰۷۹۱۴۰۰۴۲۴ تماس بگیرید.";
    }
    
    console.log("📥 پاسخ دریافت شد");
    return data.reply;
    
  } catch (error) {
    console.error("❌ خطا:", error);
    return "متأسفم. لطفاً با شماره ۰۷۹۱۴۰۰۴۲۴ تماس بگیرید.";
  }
};