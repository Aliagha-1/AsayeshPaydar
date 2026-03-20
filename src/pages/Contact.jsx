import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import './Contact.css';

function Contact() {
  const [data, setData] = useState({
    phones: [],
    whatsapp: {
      یک: '',
      دو: ''
    },
    whatsappLinks: {
      یک: '',
      دو: ''
    },
    social: {
      facebook: '',
      youtube: ''
    },
    location: '',
    workingHours: '',
    email: ''
  });
  
  const [loading, setLoading] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // ========== گرفتن اطلاعات از Firebase ==========
  useEffect(() => {
    const fetchData = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'contact_info'));
        if (!querySnapshot.empty) {
          // اولین document رو بگیر
          const docData = querySnapshot.docs[0].data();
          console.log('داده‌های دریافتی:', docData);
          
          setData({
            phones: docData.phones || [],
            whatsapp: {
              یک: docData.whatsapp?.یک || '',
              دو: docData.whatsapp?.دو || ''
            },
            whatsappLinks: {
              یک: docData.whatsappLinks?.یک || '',
              دو: docData.whatsappLinks?.دو || ''
            },
            social: {
              facebook: docData.social?.facebook || '',
              youtube: docData.social?.youtube || ''
            },
            location: docData.location || '',
            workingHours: docData.workingHours || '',
            email: docData.email || ''
          });
        }
      } catch (error) {
        console.error('خطا در دریافت اطلاعات:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ========== تشخیص اسکرول ==========
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="contact-page">
      {/* هدر ساده */}
      <div className="contact-header">
        <h1>ارتباط با ما</h1>
        <p>سولر سیستم آسایش پایدار</p>
      </div>

      {/* اطلاعات تماس - گرید ساده */}
      <div className="contact-grid">
        
        {/* تلفن‌ها */}
        {data.phones.length > 0 && (
          <div className="contact-card">
            <div className="card-icon">
              <i className="fas fa-phone"></i>
            </div>
            <h3>تلفن</h3>
            <div className="card-content">
              {data.phones.map((phone, index) => (
                <a key={index} href={`tel:${phone}`} className="contact-link">
                  {phone}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* واتساپ - شماره یک */}
        {data.whatsapp.یک && (
          <div className="contact-card whatsapp">
            <div className="card-icon">
              <i className="fab fa-whatsapp"></i>
            </div>
            <h3>واتساپ ۱</h3>
            <div className="card-content">
              <a 
                href={data.whatsappLinks.یک || `https://wa.me/${data.whatsapp.یک}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="contact-link"
              >
                {data.whatsapp.یک}
              </a>
            </div>
          </div>
        )}

        {/* واتساپ - شماره دو */}
        {data.whatsapp.دو && (
          <div className="contact-card whatsapp">
            <div className="card-icon">
              <i className="fab fa-whatsapp"></i>
            </div>
            <h3>واتساپ ۲</h3>
            <div className="card-content">
              <a 
                href={data.whatsappLinks.دو || `https://wa.me/${data.whatsapp.دو}`} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="contact-link"
              >
                {data.whatsapp.دو}
              </a>
            </div>
          </div>
        )}

        {/* ایمیل */}
        {data.email && (
          <div className="contact-card">
            <div className="card-icon">
              <i className="fas fa-envelope"></i>
            </div>
            <h3>ایمیل</h3>
            <div className="card-content">
              <a href={`mailto:${data.email}`} className="contact-link">
                {data.email}
              </a>
            </div>
          </div>
        )}

        {/* مکان */}
        {data.location && (
          <div className="contact-card">
            <div className="card-icon">
              <i className="fas fa-map-marker-alt"></i>
            </div>
            <h3>آدرس</h3>
            <div className="card-content">
              <p className="address">{data.location}</p>
            </div>
          </div>
        )}

        {/* ساعات کاری */}
        {data.workingHours && (
          <div className="contact-card">
            <div className="card-icon">
              <i className="fas fa-clock"></i>
            </div>
            <h3>ساعات کاری</h3>
            <div className="card-content">
              <p>{data.workingHours}</p>
            </div>
          </div>
        )}

      </div>

      {/* شبکه‌های اجتماعی */}
      {(data.social.facebook || data.social.youtube) && (
        <div className="social-section">
          <h3>ما را دنبال کنید</h3>
          <div className="social-links">
            {data.social.facebook && (
              <a 
                href={data.social.facebook} 
                target="_blank" 
                rel="noopener noreferrer"
                className="social-link facebook"
              >
                <i className="fab fa-facebook"></i>
                <span>فیسبوک</span>
              </a>
            )}
            {data.social.youtube && (
              <a 
                href={data.social.youtube} 
                target="_blank" 
                rel="noopener noreferrer"
                className="social-link youtube"
              >
                <i className="fab fa-youtube"></i>
                <span>یوتیوب</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* شعار ساده */}
      <div className="contact-footer">
        <p>آسایش پایدار = انرژی پایدار</p>
      </div>

      {/* دکمه برگشت به بالا */}
      {showBackToTop && (
        <button className="back-to-top" onClick={scrollToTop}>
          <i className="fas fa-arrow-up"></i>
        </button>
      )}
    </div>
  );
}

export default Contact;