import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import './Home.css';

function Home() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // اسلایدر اصلی
  const [sliderData, setSliderData] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const slideTimerRef = useRef(null);

  // سوالات متداول + سیستم ساز
  const [faqItems, setFaqItems] = useState([]);
  const [currentFaqIndex, setCurrentFaqIndex] = useState(0);
  const [typingQuestion, setTypingQuestion] = useState('');
  const [typingAnswer, setTypingAnswer] = useState('');

  // محصولات
  const [products, setProducts] = useState([]);
  const [currentProductSlide, setCurrentProductSlide] = useState(0);
  const productTimerRef = useRef(null);
  const [isProductHovered, setIsProductHovered] = useState(false);

  // پروژه‌ها
  const [projects, setProjects] = useState([]);
  const [currentProjectSlide, setCurrentProjectSlide] = useState(0);

  // سیستم‌ها (بالای خدمات)
  const [systems, setSystems] = useState([]);
  const [currentSystemSlide, setCurrentSystemSlide] = useState(0);
  const [isSystemHovered, setIsSystemHovered] = useState(false);

  // خدمات (۳ پنل ثابت)
  const [services, setServices] = useState([]);

  // اطلاعات تماس و درباره ما
  const [contactInfo, setContactInfo] = useState({ phones: [], whatsapp: '', social: {}, location: '', workingHours: '' });
  const [aboutInfo, setAboutInfo] = useState({ companyName: '', description: '', stats: {} });

  // مودال‌ها
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState(null);
  const [showSystemModal, setShowSystemModal] = useState(false);

  // ========== دریافت داده‌ها ==========
  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        // اسلایدر اصلی
        const sliderQuery = await getDocs(collection(db, 'home_slider'));
        if (!sliderQuery.empty) {
          const sliderDoc = sliderQuery.docs[0].data();
          const slides = [sliderDoc.slide1, sliderDoc.slide2, sliderDoc.slide3, sliderDoc.slide4].filter(s => s?.image);
          setSliderData(slides);
        }

        // سوالات متداول
        const faqSnap = await getDocs(collection(db, 'faq'));
        const allFaq = faqSnap.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(f => f.isActive)
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .slice(0, 5);
        setFaqItems(allFaq);

        // محصولات
        const productsSnap = await getDocs(collection(db, 'products'));
        const allProducts = productsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProducts(allProducts.slice(0, 12));

        // پروژه‌ها
        const projectsSnap = await getDocs(collection(db, 'projects'));
        const allProjects = projectsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProjects(allProjects.slice(0, 9));

        // سیستم‌ها (برای اسلایدر)
        const systemsSnap = await getDocs(collection(db, 'systems'));
        const allSystems = systemsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setSystems(allSystems.slice(0, 9));

        // خدمات (۳ تا ثابت)
        const servicesSnap = await getDocs(collection(db, 'services'));
        const allServices = servicesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setServices(allServices.slice(0, 3));

        // اطلاعات تماس
        const contactQuery = await getDocs(collection(db, 'contact_info'));
        if (!contactQuery.empty) {
          const contactDoc = contactQuery.docs[0].data();
          setContactInfo({
            phones: contactDoc.phones || [],
            whatsapp: contactDoc.whatsapp?.['1'] || '',
            social: contactDoc.social || {},
            location: contactDoc.location || '',
            workingHours: contactDoc.workingHours || ''
          });
        }

        // درباره ما
        const aboutQuery = await getDocs(collection(db, 'about_us'));
        if (!aboutQuery.empty) {
          const aboutDoc = aboutQuery.docs[0].data();
          setAboutInfo({
            companyName: aboutDoc.companyName || '',
            description: aboutDoc.description || '',
            stats: aboutDoc.stats || {}
          });
        }

      } catch (error) {
        console.error('خطا:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHomeData();
  }, []);

  // ========== اسلایدر اصلی (بدون کنترل کاربر) ==========
  useEffect(() => {
    if (sliderData.length === 0) return;
    slideTimerRef.current = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % sliderData.length);
    }, 7000);
    return () => clearInterval(slideTimerRef.current);
  }, [sliderData]);

  // ========== تایپ سوالات متداول ==========
  useEffect(() => {
    if (faqItems.length === 0) return;
    let qTimer, aTimer;
    const startTyping = () => {
      const current = faqItems[currentFaqIndex];
      if (!current) return;

      let qIndex = 0;
      setTypingQuestion('');
      const typeQuestion = () => {
        if (qIndex <= current.question.length) {
          setTypingQuestion(current.question.substring(0, qIndex));
          qIndex++;
          qTimer = setTimeout(typeQuestion, 50);
        } else {
          clearTimeout(qTimer);
          let aIndex = 0;
          setTypingAnswer('');
          const typeAnswer = () => {
            if (aIndex <= current.answer.length) {
              setTypingAnswer(current.answer.substring(0, aIndex));
              aIndex++;
              aTimer = setTimeout(typeAnswer, 30);
            } else {
              clearTimeout(aTimer);
              setTimeout(() => {
                setCurrentFaqIndex(prev => (prev + 1) % faqItems.length);
                startTyping();
              }, 3000);
            }
          };
          typeAnswer();
        }
      };
      typeQuestion();
    };
    startTyping();
    return () => {
      clearTimeout(qTimer);
      clearTimeout(aTimer);
    };
  }, [faqItems, currentFaqIndex]);

  // ========== اسلایدر محصولات با توقف در هاور ==========
  useEffect(() => {
    if (products.length === 0) return;
    const maxSlide = Math.ceil(products.length / 3) - 1;
    if (maxSlide <= 0) return;
    const startAutoSlide = () => {
      if (productTimerRef.current) clearInterval(productTimerRef.current);
      productTimerRef.current = setInterval(() => {
        setCurrentProductSlide(prev => (prev + 1) % (maxSlide + 1));
      }, 4000);
    };
    if (!isProductHovered) startAutoSlide();
    return () => clearInterval(productTimerRef.current);
  }, [products, isProductHovered]);

  // ========== اسلایدر پروژه‌ها ==========
  useEffect(() => {
    if (projects.length === 0) return;
    const maxSlide = Math.ceil(projects.length / 3) - 1;
    if (maxSlide <= 0) return;
    const timer = setInterval(() => {
      setCurrentProjectSlide(prev => (prev + 1) % (maxSlide + 1));
    }, 5000);
    return () => clearInterval(timer);
  }, [projects]);

  // ========== اسلایدر سیستم‌ها (با توقف در هاور) ==========
  useEffect(() => {
    if (systems.length === 0) return;
    const maxSlide = Math.ceil(systems.length / 3) - 1;
    if (maxSlide <= 0) return;
    const startAutoSlide = () => {
      if (window.systemTimer) clearInterval(window.systemTimer);
      window.systemTimer = setInterval(() => {
        setCurrentSystemSlide(prev => (prev + 1) % (maxSlide + 1));
      }, 5500);
    };
    if (!isSystemHovered) startAutoSlide();
    return () => clearInterval(window.systemTimer);
  }, [systems, isSystemHovered]);

  // ========== برگشت به بالا ==========
  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 400);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  // ========== توابع کمکی ==========
  const getProductImage = (product) => {
    if (product.images) {
      if (Array.isArray(product.images)) {
        if (product.images[0]?.url) return product.images[0].url;
        if (typeof product.images[0] === 'string') return product.images[0];
      }
      if (typeof product.images === 'object') {
        const firstKey = Object.keys(product.images)[0];
        if (firstKey && product.images[firstKey]?.url) return product.images[firstKey].url;
      }
    }
    if (product.image) {
      if (typeof product.image === 'string') return product.image;
      if (product.image.url) return product.image.url;
    }
    return 'https://via.placeholder.com/400x300?text=محصول';
  };

  const getSystemImage = (system) => {
    if (system.images) {
      if (system.images[0]?.url) return system.images[0].url;
      if (typeof system.images[0] === 'string') return system.images[0];
      if (system.images.url) return system.images.url;
    }
    if (system.image) {
      if (typeof system.image === 'string') return system.image;
      if (system.image.url) return system.image.url;
    }
    return 'https://via.placeholder.com/400x300?text=سیستم';
  };

  const handleWhatsApp = (item, type) => {
    const message = encodeURIComponent(`سلام، در مورد ${type} "${item.name}" اطلاعات بیشتر میخواهم.`);
    window.open(`https://wa.me/93777950738?text=${message}`, '_blank');
  };

  const handleMoreInfo = (item, type) => {
    if (type === 'product') {
      setSelectedProduct(item);
      setShowProductModal(true);
    } else if (type === 'system') {
      setSelectedSystem(item);
      setShowSystemModal(true);
    } else if (type === 'project') {
      navigate(`/project/${item.id}`);
    }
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
    <div className="home-page">
      {/* ========== اسلایدر اصلی ========== */}
      {sliderData.length > 0 && (
        <section className="hero-slider">
          <div className="slider-container">
            <div className="slider-track" style={{ transform: `translateX(-${currentSlide * 100}%)` }}>
              {sliderData.map((slide, idx) => (
                <div key={idx} className="slider-slide">
                  <img src={slide.image} alt={slide.title} />
                  <div className="slide-content">
                    <h2>{slide.title}</h2>
                    <p>{slide.subtitle}</p>
                    {slide.buttonText && (
                      <button className="slide-btn" onClick={() => navigate(slide.buttonLink || '/')}>
                        {slide.buttonText}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========== سوالات متداول + سیستم ساز ========== */}
      <div className="faq-builder-row">
        {faqItems.length > 0 && (
          <div className="faq-mini">
            <div className="faq-mini-question">{typingQuestion}<span className="cursor">|</span></div>
            <div className="faq-mini-answer">{typingAnswer}<span className="cursor">|</span></div>
          </div>
        )}
        <div className="builder-mini">
          <h4>سیستم ساز هوشمند</h4>
          <button className="btn-outline" onClick={() => navigate('/builder')}>طراحی سیستم</button>
        </div>
      </div>

      {/* ========== محصولات ویژه (اسلایدر) ========== */}
      {products.length > 0 && (
        <section
          className="products-section"
          onMouseEnter={() => setIsProductHovered(true)}
          onMouseLeave={() => setIsProductHovered(false)}
        >
          <div className="section-header">
            <h2>محصولات ویژه</h2>
            <button className="view-all" onClick={() => navigate('/products')}>مشاهده همه <i className="fas fa-arrow-left"></i></button>
          </div>
          <div className="slider-container products-slider">
            <div className="slider-track" style={{ transform: `translateX(-${currentProductSlide * 100}%)` }}>
              {Array.from({ length: Math.ceil(products.length / 3) }).map((_, slideIdx) => (
                <div key={slideIdx} className="slider-slide products-slide">
                  {products.slice(slideIdx * 3, slideIdx * 3 + 3).map(product => (
                    <div key={product.id} className="product-card">
                      <div className="product-image">
                        <img src={getProductImage(product)} alt={product.name} />
                      </div>
                      <div className="product-info">
                        <h3>{product.name}</h3>
                        <p className="product-price">{product.price?.toLocaleString()} افغانی</p>
                        <div className="product-buttons">
                          <button className="btn-outline" onClick={() => handleWhatsApp(product, 'محصول')}>
                            <i className="fab fa-whatsapp"></i> سفارش
                          </button>
                          <button className="btn-outline" onClick={() => handleMoreInfo(product, 'product')}>
                            بیشتر <i className="fas fa-arrow-left"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="slider-dots">
              {Array.from({ length: Math.ceil(products.length / 3) }).map((_, i) => (
                <span key={i} className={`dot ${i === currentProductSlide ? 'active' : ''}`} onClick={() => setCurrentProductSlide(i)} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========== پروژه‌های اخیر (اسلایدر) ========== */}
      {projects.length > 0 && (
        <section className="projects-section">
          <div className="section-header">
            <h2>پروژه‌های اخیر</h2>
            <button className="view-all" onClick={() => navigate('/projects')}>مشاهده همه <i className="fas fa-arrow-left"></i></button>
          </div>
          <div className="slider-container projects-slider">
            <div className="slider-track" style={{ transform: `translateX(-${currentProjectSlide * 100}%)` }}>
              {Array.from({ length: Math.ceil(projects.length / 3) }).map((_, slideIdx) => (
                <div key={slideIdx} className="slider-slide projects-slide">
                  {projects.slice(slideIdx * 3, slideIdx * 3 + 3).map(project => (
                    <div key={project.id} className="project-card">
                      <div className="project-image">
                        <img src={project.image1?.image1_url || project.images?.[0]?.url || 'https://via.placeholder.com/400'} alt={project.name} />
                      </div>
                      <div className="project-info">
                        <h3>{project.name}</h3>
                        <p>{project.location}</p>
                        <div className="project-buttons">
                          <button className="btn-outline" onClick={() => handleMoreInfo(project, 'project')}>
                            بیشتر <i className="fas fa-arrow-left"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="slider-dots">
              {Array.from({ length: Math.ceil(projects.length / 3) }).map((_, i) => (
                <span key={i} className={`dot ${i === currentProjectSlide ? 'active' : ''}`} onClick={() => setCurrentProjectSlide(i)} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========== سیستم‌های آماده (اسلایدر - بالای خدمات) ========== */}
      {systems.length > 0 && (
        <section
          className="systems-section"
          onMouseEnter={() => setIsSystemHovered(true)}
          onMouseLeave={() => setIsSystemHovered(false)}
        >
          <div className="section-header">
            <h2>سیستم‌های آماده</h2>
            <button className="view-all" onClick={() => navigate('/systems')}>مشاهده همه <i className="fas fa-arrow-left"></i></button>
          </div>
          <div className="slider-container systems-slider">
            <div className="slider-track" style={{ transform: `translateX(-${currentSystemSlide * 100}%)` }}>
              {Array.from({ length: Math.ceil(systems.length / 3) }).map((_, slideIdx) => (
                <div key={slideIdx} className="slider-slide systems-slide">
                  {systems.slice(slideIdx * 3, slideIdx * 3 + 3).map(system => (
                    <div key={system.id} className="system-card">
                      <div className="system-image">
                        <img src={getSystemImage(system)} alt={system.name} />
                      </div>
                      <div className="system-info">
                        <h3>{system.name}</h3>
                        <p className="system-price">{system.price?.toLocaleString()} افغانی</p>
                        <div className="system-specs">
                          {system.specs?.panelCount && (
                            <span><i className="fas fa-solar-panel"></i> پنل: {system.specs.panelCount} عدد</span>
                          )}
                          {system.specs?.batteryCount && (
                            <span><i className="fas fa-battery-full"></i> باتری: {system.specs.batteryCount} عدد</span>
                          )}
                          {system.specs?.backupTime && (
                            <span><i className="fas fa-clock"></i> پشتیبانی: {system.specs.backupTime}</span>
                          )}
                        </div>
                        <div className="system-buttons">
                          <button className="btn-outline" onClick={() => handleWhatsApp(system, 'سیستم')}>
                            <i className="fab fa-whatsapp"></i> سفارش
                          </button>
                          <button className="btn-outline" onClick={() => handleMoreInfo(system, 'system')}>
                            بیشتر <i className="fas fa-arrow-left"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="slider-dots">
              {Array.from({ length: Math.ceil(systems.length / 3) }).map((_, i) => (
                <span key={i} className={`dot ${i === currentSystemSlide ? 'active' : ''}`} onClick={() => setCurrentSystemSlide(i)} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ========== خدمات (۳ پنل ثابت) ========== */}
      {services.length > 0 && (
        <section className="services-section">
          <div className="section-header">
            <h2>خدمات ما</h2>
            <button className="view-all" onClick={() => navigate('/services')}>مشاهده همه <i className="fas fa-arrow-left"></i></button>
          </div>
          <div className="services-grid">
            {services.map(service => (
              <div key={service.id} className="service-card-static" onClick={() => navigate('/services')}>
                <div className="service-icon">{service.icon || '🔧'}</div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ========== درباره ما + ارتباط با ما ========== */}
      <div className="about-contact-section">
        <div className="about-contact-grid">
          <div className="about-info">
            <h3>درباره {aboutInfo.companyName || 'آسایش پایدار'}</h3>
            <p>{aboutInfo.description || 'شرکت آسایش پایدار در زمینه نصب و فروش سیستم‌های خورشیدی در بامیان فعالیت دارد.'}</p>
            <div className="stats-mini">
              <span>پروژه‌ها: {aboutInfo.stats?.projects || '۷۰۰+'}</span>
              <span>مشتریان: {aboutInfo.stats?.customers || '۱۵۰۰۰+'}</span>
            </div>
          </div>
          <div className="contact-info">
            <h3>ارتباط با ما</h3>
            <div className="contact-details">
              {contactInfo.phones.map((phone, i) => (
                <p key={i}><i className="fas fa-phone"></i> {phone}</p>
              ))}
              {contactInfo.whatsapp && <p><i className="fab fa-whatsapp"></i> {contactInfo.whatsapp}</p>}
              <p><i className="fas fa-map-marker-alt"></i> {contactInfo.location || 'بامیان، مرکز شهر'}</p>
            </div>
            <div className="social-links-icon">
              {contactInfo.social?.facebook && (
                <a href={contactInfo.social.facebook} target="_blank" rel="noopener" className="social-icon">
                  <i className="fab fa-facebook"></i>
                </a>
              )}
              {contactInfo.social?.youtube && (
                <a href={contactInfo.social.youtube} target="_blank" rel="noopener" className="social-icon">
                  <i className="fab fa-youtube"></i>
                </a>
              )}
              {contactInfo.whatsapp && (
                <a href={`https://wa.me/${contactInfo.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener" className="social-icon">
                  <i className="fab fa-whatsapp"></i>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========== مودال جزئیات محصول ========== */}
      {showProductModal && selectedProduct && (
        <div className="modal-overlay" onClick={() => setShowProductModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowProductModal(false)}>
              <i className="fas fa-times"></i>
            </button>
            <div className="modal-grid">
              <div className="modal-image">
                <img src={getProductImage(selectedProduct)} alt={selectedProduct.name} />
              </div>
              <div className="modal-info">
                <h2>{selectedProduct.name}</h2>
                <p className="modal-price">{selectedProduct.price?.toLocaleString()} افغانی</p>
                <p className="modal-desc">{selectedProduct.description || 'توضیحاتی موجود نیست'}</p>
                <div className="modal-specs">
                  {selectedProduct.specs && Object.entries(selectedProduct.specs).map(([key, val]) => (
                    <div key={key}><strong>{key}:</strong> {val}</div>
                  ))}
                  {selectedProduct.type === 'battery' && selectedProduct.capacity && (
                    <div><strong>ظرفیت:</strong> {selectedProduct.capacity} آمپر</div>
                  )}
                  {selectedProduct.type === 'pump' && selectedProduct.flowRate && (
                    <div><strong>دبی:</strong> {selectedProduct.flowRate} لیتر/ثانیه</div>
                  )}
                </div>
                <button className="btn-outline" onClick={() => handleWhatsApp(selectedProduct, 'محصول')}>
                  <i className="fab fa-whatsapp"></i> سفارش از طریق واتساپ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========== مودال جزئیات سیستم ========== */}
      {showSystemModal && selectedSystem && (
        <div className="modal-overlay" onClick={() => setShowSystemModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowSystemModal(false)}>
              <i className="fas fa-times"></i>
            </button>
            <div className="modal-grid">
              <div className="modal-image">
                <img src={getSystemImage(selectedSystem)} alt={selectedSystem.name} />
              </div>
              <div className="modal-info">
                <h2>{selectedSystem.name}</h2>
                <p className="modal-price">{selectedSystem.price?.toLocaleString()} افغانی</p>
                <p className="modal-desc">{selectedSystem.description || 'توضیحاتی موجود نیست'}</p>
                <div className="modal-specs">
                  {selectedSystem.specs && Object.entries(selectedSystem.specs).map(([key, val]) => (
                    <div key={key}><strong>{key}:</strong> {val}</div>
                  ))}
                </div>
                <button className="btn-outline" onClick={() => handleWhatsApp(selectedSystem, 'سیستم')}>
                  <i className="fab fa-whatsapp"></i> سفارش از طریق واتساپ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========== دکمه برگشت به بالا ========== */}
      {showBackToTop && (
        <button className="back-to-top" onClick={scrollToTop}>
          <i className="fas fa-arrow-up"></i>
        </button>
      )}
    </div>
  );
}

export default Home;