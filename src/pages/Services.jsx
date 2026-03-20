import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import './Services.css';

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // گرفتن خدمات
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'services'));
        const servicesData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        // مرتب‌سازی بر اساس order
        servicesData.sort((a, b) => (a.order || 0) - (b.order || 0));
        setServices(servicesData);
      } catch (error) {
        console.error('خطا:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  // تشخیص اسکرول
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleWhatsApp = (service) => {
    const message = encodeURIComponent(
      `سلام، در مورد خدمت "${service.title}" اطلاعات بیشتر میخواهم.`
    );
    window.open(`https://wa.me/93777950738?text=${message}`, '_blank');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>خدمات در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="services-page">
      {/* هدر */}
      <div className="services-header">
        <h1>خدمات ما</h1>
        <p>راه‌حل‌های حرفه‌ای انرژی خورشیدی</p>
      </div>

      {/* گرید خدمات */}
      <div className="services-grid">
        {services.map((service, index) => (
          <div 
            key={service.id} 
            className="service-card"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            {/* آیکون */}
            <div className="service-icon">
              {service.icon || '🔧'}
            </div>

            {/* محتوا */}
            <div className="service-content">
              <h3>{service.title}</h3>
              <p className="service-desc">{service.description}</p>

              {/* ویژگی‌ها */}
              {service.features && service.features.length > 0 && (
                <div className="service-features">
                  {service.features.slice(0, 3).map((feature, i) => (
                    <span key={i} className="feature-tag">
                      <i className="fas fa-check-circle"></i>
                      {feature}
                    </span>
                  ))}
                </div>
              )}

              {/* قیمت */}
              {service.price && (
                <div className="service-price">
                  <span>شروع از</span>
                  <strong>{service.price.toLocaleString()} افغانی</strong>
                </div>
              )}

              {/* مدت زمان */}
              {service.duration && (
                <div className="service-duration">
                  <i className="fas fa-clock"></i>
                  <span>{service.duration}</span>
                </div>
              )}

              {/* دکمه‌ها */}
              <div className="service-actions">
                <button 
                  className="btn-details"
                  onClick={() => {
                    setSelectedService(service);
                    setShowModal(true);
                  }}
                >
                  <i className="fas fa-info-circle"></i>
                  جزئیات
                </button>
                <button 
                  className="btn-whatsapp"
                  onClick={() => handleWhatsApp(service)}
                >
                  <i className="fab fa-whatsapp"></i>
                  مشاوره
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* مودال جزئیات */}
      {showModal && selectedService && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowModal(false)}>
              <i className="fas fa-times"></i>
            </button>

            <div className="modal-header">
              <div className="modal-icon">
                {selectedService.icon || '🔧'}
              </div>
              <h2>{selectedService.title}</h2>
            </div>

            <div className="modal-body">
              <p className="modal-desc">{selectedService.fullDescription || selectedService.description}</p>

              {/* ویژگی‌ها */}
              {selectedService.features && selectedService.features.length > 0 && (
                <div className="modal-section">
                  <h3>✨ ویژگی‌ها</h3>
                  <div className="features-grid">
                    {selectedService.features.map((feature, i) => (
                      <div key={i} className="feature-item">
                        <i className="fas fa-check-circle"></i>
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* مراحل */}
              {selectedService.steps && selectedService.steps.length > 0 && (
                <div className="modal-section">
                  <h3>📋 مراحل انجام کار</h3>
                  <div className="steps-list">
                    {selectedService.steps.map((step, i) => (
                      <div key={i} className="step-item">
                        <span className="step-number">{i + 1}</span>
                        <p>{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* اطلاعات تکمیلی */}
              <div className="modal-info-grid">
                {selectedService.duration && (
                  <div className="info-item">
                    <i className="fas fa-clock"></i>
                    <div>
                      <span>مدت زمان</span>
                      <strong>{selectedService.duration}</strong>
                    </div>
                  </div>
                )}
                {selectedService.warranty && (
                  <div className="info-item">
                    <i className="fas fa-shield-alt"></i>
                    <div>
                      <span>گارانتی</span>
                      <strong>{selectedService.warranty}</strong>
                    </div>
                  </div>
                )}
                {selectedService.price && (
                  <div className="info-item">
                    <i className="fas fa-tag"></i>
                    <div>
                      <span>قیمت</span>
                      <strong>{selectedService.price.toLocaleString()} افغانی</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="btn-whatsapp large"
                onClick={() => handleWhatsApp(selectedService)}
              >
                <i className="fab fa-whatsapp"></i>
                دریافت مشاوره رایگان
              </button>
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

export default Services;