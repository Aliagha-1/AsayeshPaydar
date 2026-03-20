import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import './SystemBuilder.css';

function SystemBuilder() {
  const [مرحله, setمرحله] = useState(1);
  const [نوعسیستم, setنوعسیستم] = useState(null);
  const [درحالبارگذاری, setدرحالبارگذاری] = useState(true);
  const [نمایشدکمهبالا, setنمایشدکمهبالا] = useState(false);
  
  // ========== دیتا از Firebase ==========
  const [محصولات, setمحصولات] = useState({
    سولر: [],
    باتری: [],
    اینورتر: [],
    آب‌بازک: [],
    سیم: []
  });

  const [تنظیمات, setتنظیمات] = useState(null);

  // ========== نیازهای کاربر ==========
  const [نیازها, setنیازها] = useState({
    // عمومی
    بودجه: '',
    برقشهری: false,
    
    // ========== برای سولر ==========
    برقموردنیاز: '',
    
    // سولر موجود
    داردسولر: false,
    سولرموجود: {
      تعداد: 0,
      وات: 0
    },
    
    // باتری موجود
    داردباتری: false,
    باتریموجود: {
      تعداد: 0,
      آمپر: 0
    },
    
    // اینورتر موجود
    دارداینورتر: false,
    اینورترموجود: {
      توان: 0
    },
    
    // ========== برای آب‌بازک ==========
    عمقآب: '',
    حجمآب: '',
    نوعآب‌بازک: 'DC',
    
    // برق موجود برای آب‌بازک
    داردبرق: false,
    برقموجود: {
      توان: 0,
      نوع: 'DC'
    },
    
    // ========== محصولات انتخابی ==========
    سولرانتخابی: [],
    باتریانتخابی: [],
    اینورترانتخابی: null,
    آب‌بازک‌انتخابی: null,
    سیمانتخابی: {
      نوع: null,
      طول: 0
    },
    
    // ========== مصارف جانبی ==========
    مصارفجانبی: 10000 // پیش‌فرض ۱۰۰۰۰ افغانی
  });

  // ========== نتیجه محاسبات ==========
  const [نتیجه, setنتیجه] = useState(null);
  const [نمایشانتخاب, setنمایشانتخاب] = useState({
    سولر: false,
    باتری: false,
    اینورتر: false,
    آب‌بازک: false,
    سیم: false
  });

  // ========== گرفتن محصولات از Firebase ==========
  useEffect(() => {
    const دریافتمحصولات = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'products'));
        const همهمحصولات = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setمحصولات({
          سولر: همهمحصولات.filter(p => p.type === 'solar'),
          باتری: همهمحصولات.filter(p => p.type === 'battery'),
          اینورتر: همهمحصولات.filter(p => p.type === 'inverter'),
          آب‌بازک: همهمحصولات.filter(p => p.type === 'pump'),
          سیم: همهمحصولات.filter(p => p.type === 'cable')
        });

        // دریافت تنظیمات پیش‌فرض
        const تنظیماتDoc = await getDoc(doc(db, 'calculation_settings', 'main'));
        if (تنظیماتDoc.exists()) {
          setتنظیمات(تنظیماتDoc.data());
        }

      } catch (error) {
        console.error('خطا در دریافت محصولات:', error);
      } finally {
        setدرحالبارگذاری(false);
      }
    };

    دریافتمحصولات();
  }, []);

  // ========== تشخیص اسکرول ==========
  useEffect(() => {
    const handleScroll = () => {
      setنمایشدکمهبالا(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ========== محاسبه سیستم پیشنهادی ==========
  const محاسبهسیستم = () => {
    let نتیجه = {
      سولر: [],
      باتری: [],
      اینورتر: null,
      آب‌بازک: null,
      سیم: null,
      قیمتکل: 0,
      قیمتسولر: 0,
      قیمتباتری: 0,
      قیمتاینورتر: 0,
      قیمتآب‌بازک: 0,
      قیمتسیم: 0,
      جزئیات: {
        ساعتپشتیبانی: 0,
        تعدادباتری: 0,
        توانسولرموجود: 0,
        توانسولرموردنیاز: 0,
        کسریسولر: 0
      },
      توصیه‌ها: []
    };

    if (نوعسیستم === 'سولر') {
      const برقموردنیاز = parseFloat(نیازها.برقموردنیاز) || 0;
      let توانسولرموجود = 0;
      let توانسولرموردنیاز = برقموردنیاز * 1000; // تبدیل به وات
      
      // ========== محاسبه سولر موجود ==========
      if (نیازها.داردسولر && نیازها.سولرموجود.تعداد > 0 && نیازها.سولرموجود.وات > 0) {
        توانسولرموجود = نیازها.سولرموجود.تعداد * نیازها.سولرموجود.وات;
        نتیجه.جزئیات.توانسولرموجود = توانسولرموجود;
        
        if (توانسولرموجود >= توانسولرموردنیاز) {
          نتیجه.توصیه‌ها.push('✅ سولرهای موجود شما کافی است. نیازی به خرید سولر جدید ندارید.');
        } else {
          const کسری = توانسولرموردنیاز - توانسولرموجود;
          نتیجه.جزئیات.کسریسولر = کسری;
          نتیجه.توصیه‌ها.push(`⚠️ سولرهای موجود ${(توانسولرموجود/1000).toFixed(1)} کیلووات تولید می‌کنند. برای تامین ${(کسری/1000).toFixed(1)} کیلووات باقی‌مانده، به سولر جدید نیاز دارید.`);
          
          // پیشنهاد سولر جدید برای کسری
          const توانسولرپیشفرض = تنظیمات?.defaultPanel?.power || 550;
          const تعدادموردنیاز = Math.ceil(کسری / توانسولرپیشفرض);
          const سولرپیشفرض = محصولات.سولر.find(p => p.isDefault) || محصولات.سولر[0];
          
          if (سولرپیشفرض) {
            for (let i = 0; i < تعدادموردنیاز; i++) {
              نتیجه.سولر.push(سولرپیشفرض);
              نتیجه.قیمتسولر += سولرپیشفرض.price || 0;
            }
            نتیجه.جزئیات.تعدادسولر = تعدادموردنیاز;
          }
        }
      } else {
        // کاربر سولر ندارد، پیشنهاد کامل
        const توانسولرپیشفرض = تنظیمات?.defaultPanel?.power || 550;
        const تعدادموردنیاز = Math.ceil(توانسولرموردنیاز / توانسولرپیشفرض);
        const سولرپیشفرض = محصولات.سولر.find(p => p.isDefault) || محصولات.سولر[0];
        
        if (سولرپیشفرض) {
          for (let i = 0; i < تعدادموردنیاز; i++) {
            نتیجه.سولر.push(سولرپیشفرض);
            نتیجه.قیمتسولر += سولرپیشفرض.price || 0;
          }
          نتیجه.جزئیات.تعدادسولر = تعدادموردنیاز;
        }
      }

      // ========== محاسبه باتری (همیشه نیاز است) ==========
      if (نیازها.داردباتری && نیازها.باتریموجود.تعداد > 0 && نیازها.باتریموجود.آمپر > 0) {
        const ساعتپشتیبانی = نیازها.باتریموجود.تعداد * 5; // هر باتری ۵ ساعت
        نتیجه.جزئیات.ساعتپشتیبانی = ساعتپشتیبانی;
        نتیجه.جزئیات.تعدادباتری = نیازها.باتریموجود.تعداد;
        
        // محاسبه باتری مورد نیاز بر اساس مصرف
        const باتریموردنیاز = Math.ceil(برقموردنیاز * 1000 / (200 * 12)); // فرمول تقریبی
        if (نیازها.باتریموجود.تعداد < باتریموردنیاز) {
          const کسریباتری = باتریموردنیاز - نیازها.باتریموجود.تعداد;
          نتیجه.توصیه‌ها.push(`💡 به ${باتریموردنیاز} باتری نیاز دارید. شما ${نیازها.باتریموجود.تعداد} عدد دارید. ${کسریباتری} باتری دیگر نیاز است.`);
        }
      } else {
        // پیشنهاد باتری بر اساس مصرف
        const باتریموردنیاز = Math.ceil(برقموردنیاز * 1000 / (200 * 12));
        const باتریپیشفرض = محصولات.باتری.find(b => b.isDefault) || محصولات.باتری[0];
        
        if (باتریپیشفرض) {
          for (let i = 0; i < باتریموردنیاز; i++) {
            نتیجه.باتری.push(باتریپیشفرض);
            نتیجه.قیمتباتری += باتریپیشفرض.price || 0;
          }
          نتیجه.جزئیات.تعدادباتری = باتریموردنیاز;
          نتیجه.جزئیات.ساعتپشتیبانی = باتریموردنیاز * 5;
        }
      }

      // ========== محاسبه اینورتر ==========
      if (نیازها.دارداینورتر && نیازها.اینورترموجود.توان > 0) {
        const تواناینورتر = نیازها.اینورترموجود.توان;
        نتیجه.جزئیات.تواناینورترموجود = تواناینورتر;
        
        if (تواناینورتر < برقموردنیاز) {
          نتیجه.توصیه‌ها.push(`⚠️ اینورتر موجود ${تواناینورتر} کیلووات است. برای سیستم ${برقموردنیاز} کیلوواتی، به اینورتر ${برقموردنیاز} کیلوواتی نیاز دارید.`);
          
          // پیشنهاد اینورتر جدید
          const اینورترپیشفرض = محصولات.اینورتر.find(i => i.power >= برقموردنیاز) || محصولات.اینورتر[0];
          if (اینورترپیشفرض) {
            نتیجه.اینورتر = اینورترپیشفرض;
            نتیجه.قیمتاینورتر = اینورترپیشفرض.price || 0;
          }
        }
      } else {
        const اینورترپیشفرض = محصولات.اینورتر.find(i => i.power >= برقموردنیاز) || محصولات.اینورتر[0];
        if (اینورترپیشفرض) {
          نتیجه.اینورتر = اینورترپیشفرض;
          نتیجه.قیمتاینورتر = اینورترپیشفرض.price || 0;
        }
      }
    }

    if (نوعسیستم === 'آب‌بازک') {
      const عمق = parseFloat(نیازها.عمقآب) || 0;
      const حجم = parseFloat(نیازها.حجمآب) || 0;
      
      // محاسبه توان مورد نیاز برای آب‌بازک
      const توانموردنیاز = (عمق * حجم * 0.002) / 24; // فرمول تقریبی
      
      if (نیازها.داردبرق && نیازها.برقموجود.توان > 0) {
        if (نیازها.برقموجود.توان >= توانموردنیاز) {
          نتیجه.توصیه‌ها.push('✅ برق موجود شما کافی است. نیازی به سولر نیست.');
        } else {
          const کسریبرق = توانموردنیاز - نیازها.برقموجود.توان;
          نتیجه.توصیه‌ها.push(`⚠️ برق موجود ${نیازها.برقموجود.توان.toFixed(1)} کیلووات است. برای تامین ${کسریبرق.toFixed(1)} کیلووات باقی‌مانده، به سولر نیاز دارید.`);
          
          // پیشنهاد سولر برای کسری برق
          const توانسولرپیشفرض = تنظیمات?.defaultPanel?.power || 550;
          const تعدادموردنیاز = Math.ceil(کسریبرق * 1000 / توانسولرپیشفرض);
          const سولرپیشفرض = محصولات.سولر.find(p => p.isDefault) || محصولات.سولر[0];
          
          if (سولرپیشفرض) {
            for (let i = 0; i < تعدادموردنیاز; i++) {
              نتیجه.سولر.push(سولرپیشفرض);
              نتیجه.قیمتسولر += سولرپیشفرض.price || 0;
            }
          }
        }
      } else {
        // کاربر برق ندارد، پیشنهاد سولر برای آب‌بازک
        const توانسولرپیشفرض = تنظیمات?.defaultPanel?.power || 550;
        const تعدادموردنیاز = Math.ceil(توانموردنیاز * 1000 / توانسولرپیشفرض);
        const سولرپیشفرض = محصولات.سولر.find(p => p.isDefault) || محصولات.سولر[0];
        
        if (سولرپیشفرض) {
          for (let i = 0; i < تعدادموردنیاز; i++) {
            نتیجه.سولر.push(سولرپیشفرض);
            نتیجه.قیمتسولر += سولرپیشفرض.price || 0;
          }
        }
      }
      
      // انتخاب آب‌بازک
      const آب‌بازک‌پیشفرض = محصولات.آب‌بازک.find(p => 
        p.maxDepth >= عمق && p.flow * 24 >= حجم
      ) || محصولات.آب‌بازک[0];
      
      if (آب‌بازک‌پیشفرض) {
        نتیجه.آب‌بازک = آب‌بازک‌پیشفرض;
        نتیجه.قیمتآب‌بازک = آب‌بازک‌پیشفرض.price || 0;
      }
    }

    // محاسبه سیم و کابل
    if (نیازها.سیمانتخابی.نوع && نیازها.سیمانتخابی.طول > 0) {
      const تعدادموردنیاز = Math.ceil(نیازها.سیمانتخابی.طول / 100);
      نتیجه.سیم = {
        ...نیازها.سیمانتخابی.نوع,
        تعداد: تعدادموردنیاز
      };
      نتیجه.قیمتسیم = (نیازها.سیمانتخابی.نوع.price || 0) * تعدادموردنیاز;
    }

    // جمع کل قیمت‌ها
    نتیجه.قیمتکل = نتیجه.قیمتسولر + نتیجه.قیمتباتری + نتیجه.قیمتاینورتر + 
                    نتیجه.قیمتآب‌بازک + نتیجه.قیمتسیم + (نیازها.مصارفجانبی || 0);

    // اضافه کردن مصارف جانبی به توصیه‌ها
    if (نیازها.مصارفجانبی > 0) {
      نتیجه.توصیه‌ها.push(`💰 مصارف جانبی: ${نیازها.مصارفجانبی.toLocaleString()} افغانی`);
    }

    // پیام تخمینی
    نتیجه.توصیه‌ها.push('📝 این یک محاسبه تخمینی است. برای محاسبه دقیق و مشاوره رایگان با ما تماس بگیرید.');

    setنتیجه(نتیجه);
    setمرحله(4);
  };

  // ========== ارسال به واتساپ ==========
  const ارسالبهواتساپ = () => {
    let پیام = `🔋 درخواست مشاوره سیستم خورشیدی\n\n`;
    پیام += `نوع سیستم: ${نوعسیستم}\n`;
    
    if (نوعسیستم === 'سولر') {
      پیام += `مصرف مورد نیاز: ${نیازها.برقموردنیاز} کیلووات\n`;
    } else {
      پیام += `عمق آب: ${نیازها.عمقآب} متر\n`;
      پیام += `حجم آب: ${نیازها.حجمآب} لیتر\n`;
    }
    
    if (نتیجه) {
      پیام += `\n💰 قیمت تخمینی: ${نتیجه.قیمتکل?.toLocaleString()} افغانی\n`;
      if (نتیجه.جزئیات?.ساعتپشتیبانی) {
        پیام += `⏰ پشتیبانی باتری: ${نتیجه.جزئیات.ساعتپشتیبانی} ساعت\n`;
      }
    }
    
    پیام += `\n📞 لطفاً برای مشاوره دقیقتر با من تماس بگیرید.`;
    
    const پیامنهایی = encodeURIComponent(پیام);
    window.open(`https://wa.me/93777950738?text=${پیامنهایی}`, '_blank');
  };

  const برگشتبهبالا = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (درحالبارگذاری) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="builder-page">
      <h1><i className="fas fa-cogs"></i> سازنده هوشمند سیستم</h1>

      {/* مراحل */}
      <div className="builder-steps">
        <div className={`step ${مرحله >= 1 ? 'active' : ''}`}>۱. نوع سیستم</div>
        <div className={`step ${مرحله >= 2 ? 'active' : ''}`}>۲. مشخصات</div>
        <div className={`step ${مرحله >= 3 ? 'active' : ''}`}>۳. انتخاب محصول</div>
        <div className={`step ${مرحله >= 4 ? 'active' : ''}`}>۴. نتیجه</div>
      </div>

      {/* مرحله ۱: انتخاب نوع سیستم */}
      {مرحله === 1 && (
        <div className="step-content">
          <h3>نوع سیستم مورد نیاز خود را انتخاب کنید:</h3>
          <div className="system-type-options">
            <button 
              className={`type-card ${نوعسیستم === 'سولر' ? 'selected' : ''}`}
              onClick={() => {
                setنوعسیستم('سولر');
                setمرحله(2);
              }}
            >
              <i className="fas fa-sun"></i>
              <h4>سولر سیستم</h4>
              <p>تولید برق از نور خورشید</p>
            </button>
            
            <button 
              className={`type-card ${نوعسیستم === 'آب‌بازک' ? 'selected' : ''}`}
              onClick={() => {
                setنوعسیستم('آب‌بازک');
                setمرحله(2);
              }}
            >
              <i className="fas fa-water"></i>
              <h4>آب‌بازک / کفکش</h4>
              <p>پمپ آب با انرژی خورشیدی</p>
            </button>
          </div>
        </div>
      )}

      {/* مرحله ۲: وارد کردن مشخصات */}
      {مرحله === 2 && نوعسیستم === 'سولر' && (
        <div className="step-content">
          <h3>مشخصات سولر سیستم</h3>
          
          <div className="form-group">
            <label>مصرف برق مورد نیاز (کیلووات در روز)</label>
            <input 
              type="number"
              value={نیازها.برقموردنیاز}
              onChange={(e) => setنیازها({...نیازها, برقموردنیاز: e.target.value})}
              placeholder="مثال: ۱۰"
            />
          </div>

          <div className="form-group checkbox">
            <label>
              <input 
                type="checkbox"
                checked={نیازها.داردسولر}
                onChange={(e) => setنیازها({...نیازها, داردسولر: e.target.checked})}
              />
              سولر موجود دارم
            </label>
          </div>

          {نیازها.داردسولر && (
            <div className="existing-products">
              <h4>اطلاعات سولر موجود</h4>
              <div className="form-row">
                <div className="form-group">
                  <label>تعداد</label>
                  <input 
                    type="number"
                    value={نیازها.سولرموجود.تعداد}
                    onChange={(e) => setنیازها({
                      ...نیازها, 
                      سولرموجود: {...نیازها.سولرموجود, تعداد: parseInt(e.target.value) || 0}
                    })}
                    placeholder="مثال: ۴"
                  />
                </div>
                <div className="form-group">
                  <label>وات هر سولر</label>
                  <input 
                    type="number"
                    value={نیازها.سولرموجود.وات}
                    onChange={(e) => setنیازها({
                      ...نیازها, 
                      سولرموجود: {...نیازها.سولرموجود, وات: parseInt(e.target.value) || 0}
                    })}
                    placeholder="مثال: ۵۵۰"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="form-group checkbox">
            <label>
              <input 
                type="checkbox"
                checked={نیازها.داردباتری}
                onChange={(e) => setنیازها({...نیازها, داردباتری: e.target.checked})}
              />
              باتری موجود دارم
            </label>
          </div>

          {نیازها.داردباتری && (
            <div className="existing-products">
              <h4>اطلاعات باتری موجود</h4>
              <div className="form-row">
                <div className="form-group">
                  <label>تعداد</label>
                  <input 
                    type="number"
                    value={نیازها.باتریموجود.تعداد}
                    onChange={(e) => setنیازها({
                      ...نیازها, 
                      باتریموجود: {...نیازها.باتریموجود, تعداد: parseInt(e.target.value) || 0}
                    })}
                    placeholder="مثال: ۲"
                  />
                </div>
                <div className="form-group">
                  <label>آمپر هر باتری</label>
                  <input 
                    type="number"
                    value={نیازها.باتریموجود.آمپر}
                    onChange={(e) => setنیازها({
                      ...نیازها, 
                      باتریموجود: {...نیازها.باتریموجود, آمپر: parseInt(e.target.value) || 0}
                    })}
                    placeholder="مثال: ۲۰۰"
                  />
                </div>
              </div>
              <p className="info-text">هر باتری ۵ ساعت پشتیبانی می‌دهد</p>
            </div>
          )}

          <div className="form-group checkbox">
            <label>
              <input 
                type="checkbox"
                checked={نیازها.دارداینورتر}
                onChange={(e) => setنیازها({...نیازها, دارداینورتر: e.target.checked})}
              />
              اینورتر موجود دارم
            </label>
          </div>

          {نیازها.دارداینورتر && (
            <div className="existing-products">
              <h4>اطلاعات اینورتر موجود</h4>
              <div className="form-group">
                <label>توان اینورتر (کیلووات)</label>
                <input 
                  type="number"
                  value={نیازها.اینورترموجود.توان}
                  onChange={(e) => setنیازها({
                    ...نیازها, 
                    اینورترموجود: {...نیازها.اینورترموجود, توان: parseInt(e.target.value) || 0}
                  })}
                  placeholder="مثال: ۵"
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label>مصارف جانبی (افغانی) - پیش‌فرض ۱۰۰۰۰</label>
            <input 
              type="number"
              value={نیازها.مصارفجانبی}
              onChange={(e) => setنیازها({...نیازها, مصارفجانبی: parseInt(e.target.value) || 0})}
              placeholder="مثال: ۱۰۰۰۰"
            />
          </div>

          <div className="form-group">
            <label>بودجه تقریبی (افغانی)</label>
            <input 
              type="number"
              value={نیازها.بودجه}
              onChange={(e) => setنیازها({...نیازها, بودجه: e.target.value})}
              placeholder="مثال: ۵۰۰۰۰۰"
            />
          </div>

          <div className="step-buttons">
            <button onClick={() => setمرحله(1)}>قبلی</button>
            <button onClick={() => setمرحله(3)}>مرحله بعد</button>
          </div>
        </div>
      )}

      {مرحله === 2 && نوعسیستم === 'آب‌بازک' && (
        <div className="step-content">
          <h3>مشخصات آب‌بازک</h3>
          
          <div className="form-group">
            <label>عمق آب (متر)</label>
            <input 
              type="number"
              value={نیازها.عمقآب}
              onChange={(e) => setنیازها({...نیازها, عمقآب: e.target.value})}
              placeholder="مثال: ۵۰"
            />
          </div>

          <div className="form-group">
            <label>حجم آب مورد نیاز در روز (لیتر)</label>
            <input 
              type="number"
              value={نیازها.حجمآب}
              onChange={(e) => setنیازها({...نیازها, حجمآب: e.target.value})}
              placeholder="مثال: ۵۰۰۰"
            />
          </div>

          <div className="form-group checkbox">
            <label>
              <input 
                type="checkbox"
                checked={نیازها.داردبرق}
                onChange={(e) => setنیازها({...نیازها, داردبرق: e.target.checked})}
              />
              برق موجود دارم
            </label>
          </div>

          {نیازها.داردبرق && (
            <div className="existing-products">
              <h4>اطلاعات برق موجود</h4>
              <div className="form-row">
                <div className="form-group">
                  <label>توان برق (کیلووات)</label>
                  <input 
                    type="number"
                    value={نیازها.برقموجود.توان}
                    onChange={(e) => setنیازها({
                      ...نیازها, 
                      برقموجود: {...نیازها.برقموجود, توان: parseFloat(e.target.value) || 0}
                    })}
                    placeholder="مثال: ۵"
                  />
                </div>
                <div className="form-group">
                  <label>نوع برق</label>
                  <select 
                    value={نیازها.برقموجود.نوع}
                    onChange={(e) => setنیازها({
                      ...نیازها, 
                      برقموجود: {...نیازها.برقموجود, نوع: e.target.value}
                    })}
                  >
                    <option value="DC">DC</option>
                    <option value="AC">AC</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="form-group">
            <label>نوع برق مورد نیاز آب‌بازک</label>
            <select 
              value={نیازها.نوعآب‌بازک}
              onChange={(e) => setنیازها({...نیازها, نوعآب‌بازک: e.target.value})}
            >
              <option value="DC">DC</option>
              <option value="AC">AC</option>
            </select>
          </div>

          <div className="form-group">
            <label>مصارف جانبی (افغانی) - پیش‌فرض ۱۰۰۰۰</label>
            <input 
              type="number"
              value={نیازها.مصارفجانبی}
              onChange={(e) => setنیازها({...نیازها, مصارفجانبی: parseInt(e.target.value) || 0})}
              placeholder="مثال: ۱۰۰۰۰"
            />
          </div>

          <div className="form-group">
            <label>بودجه تقریبی (افغانی)</label>
            <input 
              type="number"
              value={نیازها.بودجه}
              onChange={(e) => setنیازها({...نیازها, بودجه: e.target.value})}
              placeholder="مثال: ۲۰۰۰۰۰"
            />
          </div>

          <div className="step-buttons">
            <button onClick={() => setمرحله(1)}>قبلی</button>
            <button onClick={() => setمرحله(3)}>مرحله بعد</button>
          </div>
        </div>
      )}

      {/* مرحله ۳: انتخاب محصولات */}
      {مرحله === 3 && (
        <div className="step-content">
          <h3>محصولات مورد نیاز خود را انتخاب کنید</h3>
          
          {نوعسیستم === 'سولر' && (!نیازها.داردسولر || (نیازها.داردسولر && نتیجه?.جزئیات?.کسریسولر > 0)) && (
            <div className="product-selection-section">
              <h4>سولر</h4>
              <button 
                className="btn-select-product"
                onClick={() => setنمایشانتخاب({...نمایشانتخاب, سولر: true})}
              >
                <i className="fas fa-sun"></i> انتخاب سولر
              </button>
            </div>
          )}

          {نوعسیستم === 'سولر' && (!نیازها.داردباتری || (نیازها.داردباتری && نیازها.باتریموجود.تعداد < Math.ceil(نیازها.برقموردنیاز * 1000 / (200 * 12)))) && (
            <div className="product-selection-section">
              <h4>باتری (هر عدد ۵ ساعت پشتیبانی)</h4>
              <button 
                className="btn-select-product"
                onClick={() => setنمایشانتخاب({...نمایشانتخاب, باتری: true})}
              >
                <i className="fas fa-battery-full"></i> انتخاب باتری
              </button>
            </div>
          )}

          {نوعسیستم === 'سولر' && (!نیازها.دارداینورتر || (نیازها.دارداینورتر && نیازها.اینورترموجود.توان < نیازها.برقموردنیاز)) && (
            <div className="product-selection-section">
              <h4>اینورتر</h4>
              <button 
                className="btn-select-product"
                onClick={() => setنمایشانتخاب({...نمایشانتخاب, اینورتر: true})}
              >
                <i className="fas fa-bolt"></i> انتخاب اینورتر
              </button>
            </div>
          )}

          {نوعسیستم === 'آب‌بازک' && (
            <>
              <div className="product-selection-section">
                <h4>آب‌بازک / کفکش</h4>
                <button 
                  className="btn-select-product"
                  onClick={() => setنمایشانتخاب({...نمایشانتخاب, آب‌بازک: true})}
                >
                  <i className="fas fa-water"></i> انتخاب آب‌بازک
                </button>
              </div>
              
              {(!نیازها.داردبرق || (نیازها.داردبرق && نیازها.برقموجود.توان < (نیازها.عمقآب * نیازها.حجمآب * 0.002) / 24)) && (
                <div className="product-selection-section">
                  <h4>سولر برای تامین برق</h4>
                  <button 
                    className="btn-select-product"
                    onClick={() => setنمایشانتخاب({...نمایشانتخاب, سولر: true})}
                  >
                    <i className="fas fa-sun"></i> انتخاب سولر
                  </button>
                </div>
              )}
            </>
          )}

          <div className="product-selection-section">
            <h4>سیم و کابل</h4>
            <div className="cable-selector">
              <select 
                onChange={(e) => {
                  const سیم = محصولات.سیم.find(c => c.id === e.target.value);
                  setنیازها({
                    ...نیازها, 
                    سیمانتخابی: {...نیازها.سیمانتخابی, نوع: سیم}
                  });
                }}
              >
                <option value="">انتخاب نوع سیم</option>
                {محصولات.سیم.map(سیم => (
                  <option key={سیم.id} value={سیم.id}>
                    {سیم.name} - {سیم.price?.toLocaleString()} افغانی/۱۰۰متر
                  </option>
                ))}
              </select>
              
              <input 
                type="number"
                placeholder="طول مورد نیاز (متر)"
                value={نیازها.سیمانتخابی.طول}
                onChange={(e) => setنیازها({
                  ...نیازها, 
                  سیمانتخابی: {...نیازها.سیمانتخابی, طول: e.target.value}
                })}
              />
            </div>
          </div>

          <div className="step-buttons">
            <button onClick={() => setمرحله(2)}>قبلی</button>
            <button onClick={محاسبهسیستم}>محاسبه نهایی</button>
          </div>
        </div>
      )}

      {/* مرحله ۴: نتیجه */}
      {مرحله === 4 && نتیجه && (
        <div className="step-content result">
          <h3>نتیجه محاسبات تخمینی</h3>
          
          <div className="result-summary">
            <div className="result-item">
              <span>قیمت کل:</span>
              <strong>{نتیجه.قیمتکل?.toLocaleString()} افغانی</strong>
            </div>
            
            {نتیجه.جزئیات?.ساعتپشتیبانی > 0 && (
              <div className="result-item">
                <span>پشتیبانی باتری:</span>
                <strong>{نتیجه.جزئیات.ساعتپشتیبانی} ساعت</strong>
              </div>
            )}
          </div>

          <div className="price-breakdown">
            <h4>تفکیک قیمت‌ها:</h4>
            {نتیجه.قیمتسولر > 0 && <p>💰 سولر: {نتیجه.قیمتسولر.toLocaleString()} افغانی</p>}
            {نتیجه.قیمتباتری > 0 && <p>🔋 باتری: {نتیجه.قیمتباتری.toLocaleString()} افغانی</p>}
            {نتیجه.قیمتاینورتر > 0 && <p>⚡ اینورتر: {نتیجه.قیمتاینورتر.toLocaleString()} افغانی</p>}
            {نتیجه.قیمتآب‌بازک > 0 && <p>💧 آب‌بازک: {نتیجه.قیمتآب‌بازک.toLocaleString()} افغانی</p>}
            {نتیجه.قیمتسیم > 0 && <p>🔌 سیم و کابل: {نتیجه.قیمتسیم.toLocaleString()} افغانی</p>}
            {نیازها.مصارفجانبی > 0 && <p>🛠️ مصارف جانبی: {نیازها.مصارفجانبی.toLocaleString()} افغانی</p>}
          </div>

          <div className="result-products">
            <h4>محصولات پیشنهادی:</h4>
            
            {نتیجه.سولر.length > 0 && (
              <div className="result-category">
                <h5>سولر ({نتیجه.سولر.length} عدد)</h5>
                {نتیجه.سولر.map((سولر, i) => (
                  <div key={i} className="result-product">
                    <span>{سولر.name}</span>
                    <span>{سولر.price?.toLocaleString()} افغانی</span>
                  </div>
                ))}
              </div>
            )}

            {نتیجه.باتری.length > 0 && (
              <div className="result-category">
                <h5>باتری ({نتیجه.باتری.length} عدد) - {نتیجه.باتری.length * 5} ساعت پشتیبانی</h5>
                {نتیجه.باتری.map((باتری, i) => (
                  <div key={i} className="result-product">
                    <span>{باتری.name}</span>
                    <span>{باتری.price?.toLocaleString()} افغانی</span>
                  </div>
                ))}
              </div>
            )}

            {نتیجه.اینورتر && (
              <div className="result-category">
                <h5>اینورتر</h5>
                <div className="result-product">
                  <span>{نتیجه.اینورتر.name}</span>
                  <span>{نتیجه.اینورتر.price?.toLocaleString()} افغانی</span>
                </div>
              </div>
            )}

            {نتیجه.آب‌بازک && (
              <div className="result-category">
                <h5>آب‌بازک / کفکش</h5>
                <div className="result-product">
                  <span>{نتیجه.آب‌بازک.name}</span>
                  <span>{نتیجه.آب‌بازک.price?.toLocaleString()} افغانی</span>
                </div>
              </div>
            )}
          </div>

          {نتیجه.توصیه‌ها.length > 0 && (
            <div className="recommendations">
              <h4>توصیه‌ها و نکات:</h4>
              <ul>
                {نتیجه.توصیه‌ها.map((توصیه, i) => (
                  <li key={i}>{توصیه}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="result-buttons">
            <button 
              className="btn-whatsapp"
              onClick={ارسالبهواتساپ}
            >
              <i className="fab fa-whatsapp"></i> ارسال به واتساپ
            </button>
            <button onClick={() => setمرحله(1)}>
              <i className="fas fa-redo"></i> شروع مجدد
            </button>
          </div>

          <p className="estimate-note">
            ⚠️ این یک محاسبه تخمینی است. برای محاسبه دقیق و مشاوره رایگان با ما تماس بگیرید.
          </p>
        </div>
      )}

      {/* ========== مودال‌های انتخاب محصول ========== */}

      {/* مودال انتخاب سولر */}
      {نمایشانتخاب.سولر && (
        <div className="modal-overlay" onClick={() => setنمایشانتخاب({...نمایشانتخاب, سولر: false})}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>انتخاب سولر</h3>
              <button className="modal-close" onClick={() => setنمایشانتخاب({...نمایشانتخاب, سولر: false})}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              {محصولات.سولر.map(محصول => (
                <div key={محصول.id} className="product-select-item">
                  <div className="product-info">
                    <h4>{محصول.name}</h4>
                    <div className="product-specs">
                      <span><i className="fas fa-bolt"></i> {محصول.power} وات</span>
                      {محصول.company && <span><i className="fas fa-building"></i> {محصول.company}</span>}
                    </div>
                    <div className="product-price">{محصول.price?.toLocaleString()} افغانی</div>
                  </div>
                  <button 
                    className="btn-select"
                    onClick={() => {
                      setنیازها({
                        ...نیازها,
                        سولرانتخابی: [...نیازها.سولرانتخابی, محصول]
                      });
                      setنمایشانتخاب({...نمایشانتخاب, سولر: false});
                    }}
                  >
                    انتخاب
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* مودال انتخاب باتری */}
      {نمایشانتخاب.باتری && (
        <div className="modal-overlay" onClick={() => setنمایشانتخاب({...نمایشانتخاب, باتری: false})}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>انتخاب باتری (هر عدد ۵ ساعت پشتیبانی)</h3>
              <button className="modal-close" onClick={() => setنمایشانتخاب({...نمایشانتخاب, باتری: false})}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              {محصولات.باتری.map(محصول => (
                <div key={محصول.id} className="product-select-item">
                  <div className="product-info">
                    <h4>{محصول.name}</h4>
                    <div className="product-specs">
                      <span><i className="fas fa-battery-full"></i> {محصول.capacity} آمپر</span>
                      {محصول.company && <span><i className="fas fa-building"></i> {محصول.company}</span>}
                    </div>
                    <div className="product-price">{محصول.price?.toLocaleString()} افغانی</div>
                    <div className="product-suitable">پشتیبانی: ۵ ساعت</div>
                  </div>
                  <button 
                    className="btn-select"
                    onClick={() => {
                      setنیازها({
                        ...نیازها,
                        باتریانتخابی: [...نیازها.باتریانتخابی, محصول]
                      });
                      setنمایشانتخاب({...نمایشانتخاب, باتری: false});
                    }}
                  >
                    انتخاب
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* مودال انتخاب اینورتر */}
      {نمایشانتخاب.اینورتر && (
        <div className="modal-overlay" onClick={() => setنمایشانتخاب({...نمایشانتخاب, اینورتر: false})}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>انتخاب اینورتر</h3>
              <button className="modal-close" onClick={() => setنمایشانتخاب({...نمایشانتخاب, اینورتر: false})}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              {محصولات.اینورتر.map(محصول => (
                <div key={محصول.id} className="product-select-item">
                  <div className="product-info">
                    <h4>{محصول.name}</h4>
                    <div className="product-specs">
                      <span><i className="fas fa-bolt"></i> {محصول.power} کیلووات</span>
                      {محصول.company && <span><i className="fas fa-building"></i> {محصول.company}</span>}
                    </div>
                    <div className="product-price">{محصول.price?.toLocaleString()} افغانی</div>
                  </div>
                  <button 
                    className="btn-select"
                    onClick={() => {
                      setنیازها({...نیازها, اینورترانتخابی: محصول});
                      setنمایشانتخاب({...نمایشانتخاب, اینورتر: false});
                    }}
                  >
                    انتخاب
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* مودال انتخاب آب‌بازک */}
      {نمایشانتخاب.آب‌بازک && (
        <div className="modal-overlay" onClick={() => setنمایشانتخاب({...نمایشانتخاب, آب‌بازک: false})}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>انتخاب آب‌بازک / کفکش</h3>
              <button className="modal-close" onClick={() => setنمایشانتخاب({...نمایشانتخاب, آب‌بازک: false})}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              {محصولات.آب‌بازک.map(محصول => (
                <div key={محصول.id} className="product-select-item">
                  <div className="product-info">
                    <h4>{محصول.name}</h4>
                    <div className="product-specs">
                      <span><i className="fas fa-bolt"></i> {محصول.power} وات</span>
                      <span><i className="fas fa-water"></i> عمق {محصول.maxDepth} متر</span>
                      <span><i className="fas fa-tint"></i> {محصول.flow} لیتر/ثانیه</span>
                    </div>
                    <div className="product-price">{محصول.price?.toLocaleString()} افغانی</div>
                  </div>
                  <button 
                    className="btn-select"
                    onClick={() => {
                      setنیازها({...نیازها, آب‌بازک‌انتخابی: محصول});
                      setنمایشانتخاب({...نمایشانتخاب, آب‌بازک: false});
                    }}
                  >
                    انتخاب
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* دکمه برگشت به بالا */}
      {نمایشدکمهبالا && (
        <button className="back-to-top" onClick={برگشتبهبالا}>
          <i className="fas fa-arrow-up"></i>
        </button>
      )}
    </div>
  );
}

export default SystemBuilder;