import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import './About.css';

function About() {
  const [data, setData] = useState({
    companyName: '',
    fullName: '',
    description: '',
    established: '',
    location: '',
    logo: '',
    mission: '',
    vision: '',
    stats: {
      projects: '۰',
      customers: '۰',
      engineers: '۰',
      experience: '۰'
    },
    values: {},
    developer: {
      name: '',
      role: '',
      avatar: '',
      bio: '',
      contact: {
        email: '',
        github: '',
        phone1: '',
        phone2: '',
        whatsapp: ''
      }
    }
  });
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('company');
  const [showBackToTop, setShowBackToTop] = useState(false);

  // ========== گرفتن اطلاعات از Firebase ==========
  useEffect(() => {
    const fetchData = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'about_us'));
        if (!querySnapshot.empty) {
          const docData = querySnapshot.docs[0].data();
          console.log('داده‌های دریافتی:', docData);
          
          setData({
            companyName: docData.companyName || 'آسایش پایدار',
            fullName: docData.fullName || 'شرکت سولر سیستم آسایش پایدار',
            description: docData.description || '',
            established: docData.established || '۱۴۰۲',
            location: docData.location || 'بامیان، افغانستان',
            logo: docData.logo || '/images/logo.png',
            mission: docData.mission || 'تامین انرژی پاک و پایدار برای همه مردم افغانستان',
            vision: docData.vision || 'سبز کردن افغانستان با انرژی خورشیدی',
            stats: {
              projects: docData.stats?.projects || '۷۰۰+',
              customers: docData.stats?.customers || '۱۵۰۰۰+',
              engineers: docData.stats?.engineers || '۱۵+',
              experience: docData.stats?.experience || '۳'
            },
            values: docData.values || {},
            developer: {
              name: docData.developer?.name || '',
              role: docData.developer?.role || 'برنامه‌نویس و توسعه‌دهنده',
              avatar: docData.developer?.avatar || '',
              bio: docData.developer?.bio || '',
              contact: {
                email: docData.developer?.contact?.email || '',
                github: docData.developer?.contact?.github || '',
                phone1: docData.developer?.contact?.phone1 || '',
                phone2: docData.developer?.contact?.phone2 || '',
                whatsapp: docData.developer?.contact?.whatsapp || ''
              }
            }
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

  // تبدیل values از map به آرایه برای نمایش
  const valuesArray = Object.keys(data.values).map(key => data.values[key]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="about-page">
      <h1><i className="fas fa-info-circle"></i> درباره ما</h1>

      {/* تب‌ها */}
      <div className="about-tabs">
        <button 
          className={`tab-btn ${activeTab === 'company' ? 'active' : ''}`}
          onClick={() => setActiveTab('company')}
        >
          <i className="fas fa-building"></i>
          شرکت
        </button>
        <button 
          className={`tab-btn ${activeTab === 'developer' ? 'active' : ''}`}
          onClick={() => setActiveTab('developer')}
        >
          <i className="fas fa-code"></i>
          برنامه‌نویس
        </button>
      </div>

      {/* ========== تب شرکت ========== */}
      {activeTab === 'company' && (
        <div className="company-tab">
          {/* لوگو و نام شرکت */}
          <div className="company-header">
            {data.logo && (
              <img src={data.logo} alt={data.companyName} className="company-logo" />
            )}
            <h2>{data.fullName}</h2>
            <p className="company-sub">{data.companyName}</p>
          </div>

          {/* توضیحات شرکت */}
          {data.description && (
            <div className="company-description">
              <p>{data.description}</p>
              <div className="company-meta">
                <span><i className="fas fa-calendar"></i> تأسیس: {data.established}</span>
                <span><i className="fas fa-map-marker-alt"></i> {data.location}</span>
              </div>
            </div>
          )}

          {/* آمار */}
          <div className="stats-grid">
            <div className="stat-card">
              <i className="fas fa-tasks"></i>
              <span className="stat-number">{data.stats.projects}</span>
              <span className="stat-label">پروژه موفق</span>
            </div>
            <div className="stat-card">
              <i className="fas fa-users"></i>
              <span className="stat-number">{data.stats.customers}</span>
              <span className="stat-label">مشتری راضی</span>
            </div>
            <div className="stat-card">
              <i className="fas fa-user-tie"></i>
              <span className="stat-number">{data.stats.engineers}</span>
              <span className="stat-label">مهندس مجرب</span>
            </div>
            <div className="stat-card">
              <i className="fas fa-calendar-alt"></i>
              <span className="stat-number">{data.stats.experience}</span>
              <span className="stat-label">سال تجربه</span>
            </div>
          </div>

          {/* ماموریت و چشم‌انداز */}
          {(data.mission || data.vision) && (
            <div className="mission-vision">
              {data.mission && (
                <div className="mission-card">
                  <i className="fas fa-bullseye"></i>
                  <h3>ماموریت ما</h3>
                  <p>{data.mission}</p>
                </div>
              )}
              {data.vision && (
                <div className="vision-card">
                  <i className="fas fa-eye"></i>
                  <h3>چشم‌انداز</h3>
                  <p>{data.vision}</p>
                </div>
              )}
            </div>
          )}

          {/* ارزش‌ها */}
          {valuesArray.length > 0 && (
            <div className="values-section">
              <h3><i className="fas fa-star"></i> ارزش‌های ما</h3>
              <div className="values-grid">
                {valuesArray.map((value, index) => (
                  <div key={index} className="value-card">
                    <i className={`fas ${value.icon || 'fa-check-circle'}`}></i>
                    <h4>{value.title}</h4>
                    <p>{value.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========== تب برنامه‌نویس ========== */}
      {activeTab === 'developer' && (
        <div className="developer-tab">
          <div className="developer-card">
           

            {/* اطلاعات برنامه‌نویس */}
            <div className="developer-info">
              <h2>{data.developer.name || 'علی آغا مذکا'}</h2>
              <p className="developer-role">
                <i className="fas fa-code"></i> {data.developer.role}
              </p>
              
              {/* بیوگرافی */}
              {data.developer.bio && (
                <div className="developer-bio">
                  <i className="fas fa-quote-right"></i>
                  {data.developer.bio}
                  <i className="fas fa-quote-left"></i>
                </div>
              )}

              {/* لیست تماس */}
              <div className="contact-list">
                {/* تلفن ۱ */}
                {data.developer.contact.phone1 && (
                  <a href={`tel:${data.developer.contact.phone1}`} className="contact-item">
                    <i className="fas fa-phone"></i>
                    <span>{data.developer.contact.phone1}</span>
                  </a>
                )}

                {/* تلفن ۲ */}
                {data.developer.contact.phone2 && (
                  <a href={`tel:${data.developer.contact.phone2}`} className="contact-item">
                    <i className="fas fa-phone"></i>
                    <span>{data.developer.contact.phone2}</span>
                  </a>
                )}

                {/* واتساپ */}
                {data.developer.contact.whatsapp && (
                  <a 
                    href={data.developer.contact.whatsapp} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="contact-item whatsapp"
                  >
                    <i className="fab fa-whatsapp"></i>
                    <span>واتساپ</span>
                  </a>
                )}

                {/* ایمیل */}
                {data.developer.contact.email && (
                  <a href={`mailto:${data.developer.contact.email}`} className="contact-item">
                    <i className="fas fa-envelope"></i>
                    <span>{data.developer.contact.email}</span>
                  </a>
                )}

                {/* گیت‌هاب */}
                {data.developer.contact.github && (
                  <a href={data.developer.contact.github} target="_blank" rel="noopener" className="contact-item">
                    <i className="fab fa-github"></i>
                    <span>گیت‌هاب</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* دکمه برگشت به بالا */}
      {showBackToTop && (
        <button className="back-to-top" onClick={scrollToTop}>
          <i className="fas fa-arrow-up"></i>
        </button>
      )}
    </div>
  );
}

export default About;