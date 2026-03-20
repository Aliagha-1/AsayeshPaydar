import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { chatWithGemini } from '../services/gemini';
import { db } from '../firebase/config';
import { collection, getDocs, query, where, limit } from 'firebase/firestore';
import './ChatBot.css';

function ChatBot() {
  const navigate = useNavigate();
  const location = useLocation();
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      text: 'سلام! به چت بات آسایش پایدار خوش آمدید. چطور میتونم کمکتون کنم؟', 
      sender: 'bot',
      suggestions: ['مشاوره', 'واتساپ', 'آدرس', 'پنل ۵۵۰ وات']
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [suggestionsLoaded, setSuggestionsLoaded] = useState(false);
  const [typingText, setTypingText] = useState('');
  const [typingIndex, setTypingIndex] = useState(0);
  const [showTyping, setShowTyping] = useState(false);
  const [charIndex, setCharIndex] = useState(0);
  const messagesEndRef = useRef(null);
  const chatToggleRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // ========== اسکرول خودکار به پایین ==========
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ========== انیمیشن تایپ حرف به حرف روی دکمه ==========
  const typingSuggestions = [
    'سولر سیستم ۳ کیلووات',
    'باتری ۲۰۰ آمپر چند؟',
    'واتر پمپ ۲ اینچ',
    'آدرس فروشگاه',
    'مشاوره رایگان',
    'قیمت پنل ۵۵۰ وات'
  ];

  useEffect(() => {
    if (!isOpen && showTyping) {
      // ریست کردن انیمیشن تایپ
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      const currentText = typingSuggestions[typingIndex];
      
      if (charIndex < currentText.length) {
        // اضافه کردن حرف بعدی
        typingTimeoutRef.current = setTimeout(() => {
          setTypingText(prev => prev + currentText[charIndex]);
          setCharIndex(prev => prev + 1);
        }, 100); // سرعت تایپ: ۱۰۰ میلی‌ثانیه بین هر حرف
      } else {
        // وقتی متن کامل شد، ۲ ثانیه صبر کن و بعد به سراغ سوال بعدی برو
        typingTimeoutRef.current = setTimeout(() => {
          setTypingText('');
          setCharIndex(0);
          setTypingIndex((prev) => (prev + 1) % typingSuggestions.length);
        }, 2000);
      }

      return () => {
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
      };
    }
  }, [isOpen, showTyping, typingIndex, charIndex]);

  // شروع انیمیشن وقتی چت بسته است
  useEffect(() => {
    if (!isOpen) {
      setShowTyping(true);
      setTypingText('');
      setCharIndex(0);
    } else {
      setShowTyping(false);
      setTypingText('');
    }
  }, [isOpen]);

  // ========== دریافت سوالات پیشنهادی بر اساس صفحه و حافظه ==========
  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        console.log('📥 دریافت سوالات برای صفحه:', location.pathname);
        let newSuggestions = [];
        const path = location.pathname;

        // سوالات عمومی
        newSuggestions.push('مشاوره');
        newSuggestions.push('واتساپ');
        newSuggestions.push('آدرس');
        newSuggestions.push('فیسبوک');
        newSuggestions.push('یوتیوب');

        // آدرس دقیق
        newSuggestions.push('آدرس دقیق');

        // سوالات اختصاصی بر اساس صفحه
        if (path.includes('/products') || path === '/') {
          try {
            const productsSnap = await getDocs(collection(db, 'products'));
            const products = productsSnap.docs.slice(0, 5).map(doc => doc.data());
            
            products.forEach(p => {
              if (p.type === 'solar' && p.power) {
                newSuggestions.push(`پنل ${p.power} وات`);
              } else if (p.type === 'battery' && p.capacity) {
                newSuggestions.push(`باتری ${p.capacity} آمپر`);
              } else if (p.type === 'pump' && p.diameter) {
                newSuggestions.push(`پمپ ${p.diameter} اینچ`);
              } else if (p.name) {
                newSuggestions.push(p.name.substring(0, 20));
              }
            });
          } catch (e) {}
          
          newSuggestions.push('گران ترین محصول');
          newSuggestions.push('پنل ۵۵۰ وات');
          
        } else if (path.includes('/projects')) {
          newSuggestions.push('آخرین پروژه');
          newSuggestions.push('پروژه بامیان');
          
        } else if (path.includes('/services')) {
          newSuggestions.push('قیمت نصب');
          newSuggestions.push('مدت زمان');
          
        } else if (path.includes('/systems')) {
          newSuggestions.push('سیستم ۳ کیلووات');
          newSuggestions.push('سیستم ارزان');
          
        } else if (path.includes('/builder')) {
          newSuggestions.push('سیستم ساز');
          newSuggestions.push('محاسبه مصرف');
        }

        // حذف تکراری‌ها
        const uniqueSuggestions = [...new Set(newSuggestions)].filter(s => s && s.length > 0);
        setSuggestions(uniqueSuggestions.slice(0, 8));
        setSuggestionsLoaded(true);
        
      } catch (error) {
        console.error('خطا در دریافت سوالات:', error);
        setSuggestions(['مشاوره', 'واتساپ', 'آدرس', 'پنل ۵۵۰ وات', 'باتری ۲۰۰ آمپر']);
      }
    };

    if (isOpen && !suggestionsLoaded) {
      fetchSuggestions();
    }
  }, [location.pathname, isOpen, suggestionsLoaded]);

  // ========== ریست سوالات با تغییر صفحه ==========
  useEffect(() => {
    setSuggestionsLoaded(false);
    setShowSuggestions(true);
  }, [location.pathname]);

  // ========== ارسال پیام ==========
  const handleSend = async (text = input) => {
    if (!text.trim()) return;

    const userMessage = { id: Date.now(), text, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setShowSuggestions(false);

    try {
      const response = await chatWithGemini(text);
      
      // تولید سوالات مرتبط بر اساس پاسخ
      let relatedSuggestions = [];
      if (text.includes('پنل') || text.includes('سولر')) {
        relatedSuggestions = ['قیمت پنل ۵۵۰', 'گرید A', 'گرید B', 'نصب پنل'];
      } else if (text.includes('باتری')) {
        relatedSuggestions = ['باتری ۲۰۰ آمپر', 'باتری ژل', 'عمر باتری'];
      } else if (text.includes('پمپ') || text.includes('واتر')) {
        relatedSuggestions = ['پمپ ۲ اینچ', 'عمق چاه', 'نصب پمپ'];
      } else if (text.includes('آدرس')) {
        relatedSuggestions = ['تلفن', 'واتساپ', 'ساعات کاری'];
      } else {
        relatedSuggestions = ['مشاوره', 'واتساپ', 'محصولات', 'پروژه‌ها'];
      }

      const botMessage = { 
        id: Date.now() + 1, 
        text: response, 
        sender: 'bot',
        suggestions: relatedSuggestions.slice(0, 4),
        links: extractLinks(text, response),
        context: text // ذخیره متن سوال برای حفظ context
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage = { id: Date.now() + 1, text: 'خطا در ارتباط با سرور', sender: 'bot' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  // ========== استخراج لینک‌های مرتبط از پیام ==========
  const extractLinks = (userMessage, botResponse) => {
    const links = [];
    
    if (userMessage.includes('فیسبوک') || botResponse.includes('فیسبوک')) {
      links.push({ type: 'facebook', url: 'https://www.facebook.com/share/1Csr4oJHd5/', label: 'فیسبوک' });
    }
    if (userMessage.includes('یوتیوب') || botResponse.includes('یوتیوب')) {
      links.push({ type: 'youtube', url: 'https://www.youtube.com/@Asayesh_payadar_solarsystem', label: 'یوتیوب' });
    }
    if (userMessage.includes('واتساپ') || botResponse.includes('واتساپ')) {
      links.push({ type: 'whatsapp', url: 'https://wa.me/93777950738', label: 'واتساپ' });
    }
    
    return links;
  };

  // ========== کلیک روی سوال پیشنهادی ==========
  const handleSuggestionClick = (suggestion) => {
    handleSend(suggestion);
  };

  // ========== بستن سوالات ==========
  const handleCloseSuggestions = () => {
    setShowSuggestions(false);
  };

  // ========== رفتن به صفحه محصول ==========
  const handleProductLink = (productId) => {
    navigate(`/product/${productId}`);
    setIsOpen(false);
  };

  // ========== گرفتن ۳ سوال اول برای نمایش روی دکمه ==========
  const getTopSuggestions = () => {
    return suggestions.slice(0, 3);
  };

  // ========== محاسبه عرض دکمه بر اساس متن تایپ شده ==========
  const getButtonWidth = () => {
    const baseWidth = 45; // عرض پایه (آیکون + فاصله)
    const textWidth = typingText.length * 9; // هر حرف تقریباً ۹ پیکسل
    return Math.min(baseWidth + textWidth, 350); // حداکثر ۳۵۰ پیکسل
  };

  return (
    <>
      {/* دکمه چت با انیمیشن تایپ حرف به حرف */}
      <div className={`chat-container ${isOpen ? 'open' : ''}`}>
        {!isOpen && (
          <button 
            ref={chatToggleRef}
            className="chat-toggle" 
            onClick={() => setIsOpen(true)}
            style={{ width: `${getButtonWidth()}px` }}
          >
            <i className="fas fa-comment"></i>
            {showTyping && (
              <div className="chat-typing-text">
                {typingText}
                <span className="cursor">|</span>
              </div>
            )}
          </button>
        )}

        {/* پنجره چت */}
        {isOpen && (
          <div className="chat-window">
            <div className="chat-header">
              <div className="chat-header-info">
                <div className="chat-icon">
                  <i className="fas fa-robot"></i>
                </div>
                <div>
                  <h3>چت بات آسایش پایدار</h3>
                  <p>پرسش‌های خود را بپرسید</p>
                </div>
              </div>
              <button className="chat-close" onClick={() => setIsOpen(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            {/* پیام‌ها */}
            <div className="chat-messages">
              {messages.map((msg) => (
                <div key={msg.id} className={`message-wrapper ${msg.sender}`}>
                  {msg.sender === 'bot' && (
                    <div className="bot-avatar">
                      <i className="fas fa-robot"></i>
                    </div>
                  )}
                  <div className={`message ${msg.sender}`}>
                    <div className="message-content">{msg.text}</div>
                    
                    {/* لینک‌های سریع */}
                    {msg.links && msg.links.length > 0 && (
                      <div className="message-links">
                        {msg.links.map((link, i) => (
                          <a
                            key={i}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`link-btn ${link.type}`}
                          >
                            <i className={`fab fa-${link.type}`}></i>
                            {link.label}
                          </a>
                        ))}
                      </div>
                    )}

                    {/* سوالات مرتبط */}
                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="message-suggestions">
                        {msg.suggestions.map((s, i) => (
                          <button
                            key={i}
                            className="suggestion-chip"
                            onClick={() => handleSuggestionClick(s)}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="message-wrapper bot">
                  <div className="bot-avatar">
                    <i className="fas fa-robot"></i>
                  </div>
                  <div className="message bot typing">
                    <div className="typing-indicator">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* سوالات پیشنهادی بالای کیبورد */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="chat-suggestions-top">
                <div className="suggestions-header">
                  <span>سوالات پیشنهادی:</span>
                  <button className="close-suggestions" onClick={handleCloseSuggestions}>
                    <i className="fas fa-times"></i>
                  </button>
                </div>
                <div className="suggestions-list">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      className="suggestion-chip"
                      onClick={() => handleSuggestionClick(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ورودی */}
            <div className="chat-input">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="سوال خود را بپرسید..."
              />
              <button onClick={() => handleSend()} disabled={!input.trim()}>
                <i className="fas fa-paper-plane"></i>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default ChatBot;