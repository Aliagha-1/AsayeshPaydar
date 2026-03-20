import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import './Systems.css';

function Systems() {
  const navigate = useNavigate();
  const [systems, setSystems] = useState([]);
  const [filteredSystems, setFilteredSystems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);
  
  // فیلترها
  const [selectedType, setSelectedType] = useState('all');
  const [selectedVoltage, setSelectedVoltage] = useState('all');
  const [selectedRating, setSelectedRating] = useState(0);
  const [sortBy, setSortBy] = useState('default');
  const [searchTerm, setSearchTerm] = useState('');
  
  // مودال
  const [selectedSystem, setSelectedSystem] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  // فرم نظر
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [commentForm, setCommentForm] = useState({
    name: '',
    email: '',
    rating: 5,
    text: ''
  });

  // ========== گرفتن سیستم‌ها از Firebase ==========
  useEffect(() => {
    const fetchSystems = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'systems'));
        const systemsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setSystems(systemsData);
        setFilteredSystems(systemsData);
        
      } catch (error) {
        console.error('خطا در دریافت سیستم‌ها:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSystems();
  }, []);

  // ========== اعمال فیلترها ==========
  useEffect(() => {
    let result = [...systems];

    // فیلتر بر اساس نوع
    if (selectedType !== 'all') {
      result = result.filter(s => s.type === selectedType);
    }

    // فیلتر بر اساس ولتاژ
    if (selectedVoltage !== 'all') {
      result = result.filter(s => s.voltage === selectedVoltage);
    }

    // فیلتر بر اساس امتیاز
    if (selectedRating > 0) {
      result = result.filter(s => (s.rating || 0) >= selectedRating);
    }

    // جستجو
    if (searchTerm) {
      result = result.filter(s => 
        s.name?.includes(searchTerm) || 
        s.description?.includes(searchTerm) ||
        s.power?.includes(searchTerm)
      );
    }

    // مرتب‌سازی
    switch(sortBy) {
      case 'priceAsc':
        result.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'priceDesc':
        result.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'ratingDesc':
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'powerDesc':
        result.sort((a, b) => parseFloat(b.power || 0) - parseFloat(a.power || 0));
        break;
      default:
        break;
    }

    setFilteredSystems(result);
  }, [systems, selectedType, selectedVoltage, selectedRating, searchTerm, sortBy]);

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

  // ========== واتساپ ==========
  const handleWhatsApp = (system) => {
    const message = encodeURIComponent(
      `سلام، در مورد سیستم "${system.name}" با قیمت ${system.price?.toLocaleString()} افغانی اطلاعات بیشتر میخواهم.`
    );
    window.open(`https://wa.me/93777950738?text=${message}`, '_blank');
  };

  // ========== ثبت نظر ==========
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    
    const newComment = {
      ...commentForm,
      systemId: selectedSystem.id,
      date: new Date().toLocaleDateString('fa-IR'),
      status: 'pending'
    };

    // اینجا به Firebase اضافه کن
    console.log('نظر جدید:', newComment);
    
    alert('نظر شما ثبت شد. پس از تایید نمایش داده میشود.');
    setShowCommentModal(false);
    setCommentForm({ name: '', email: '', rating: 5, text: '' });
  };

  // ========== تابع دریافت عکس ==========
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
    return 'https://via.placeholder.com/600x400?text=بدون+عکس';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>در حال بارگذاری سیستم‌ها...</p>
      </div>
    );
  }

  return (
    <div className="systems-page">
      <h1><i className="fas fa-cogs"></i> سیستم‌های آماده</h1>

      {/* ========== فیلترهای پیشرفته ========== */}
      <div className="filters-advanced">
        {/* جستجو */}
        <div className="search-box">
          <i className="fas fa-search"></i>
          <input
            type="text"
            placeholder="جستجوی سیستم..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filters-grid">
          {/* فیلتر نوع */}
          <div className="filter-group">
            <label><i className="fas fa-tag"></i> نوع سیستم</label>
            <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)}>
              <option value="all">همه انواع</option>
              <option value="solar">سولر</option>
              <option value="water">واتر پمپ</option>
              <option value="hybrid">ترکیبی</option>
            </select>
          </div>

          {/* فیلتر ولتاژ */}
          <div className="filter-group">
            <label><i className="fas fa-bolt"></i> ولتاژ</label>
            <select value={selectedVoltage} onChange={(e) => setSelectedVoltage(e.target.value)}>
              <option value="all">همه</option>
              <option value="AC">AC</option>
              <option value="DC">DC</option>
              <option value="AC/DC">AC/DC</option>
            </select>
          </div>

          {/* فیلتر امتیاز */}
          <div className="filter-group">
            <label><i className="fas fa-star"></i> حداقل امتیاز</label>
            <select value={selectedRating} onChange={(e) => setSelectedRating(Number(e.target.value))}>
              <option value="0">همه امتیازها</option>
              <option value="4">۴ به بالا</option>
              <option value="4.5">۴.۵ به بالا</option>
              <option value="4.8">۴.۸ به بالا</option>
            </select>
          </div>

          {/* مرتب‌سازی */}
          <div className="filter-group">
            <label><i className="fas fa-sort"></i> مرتب‌سازی</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="default">پیش‌فرض</option>
              <option value="priceAsc">قیمت: کم به زیاد</option>
              <option value="priceDesc">قیمت: زیاد به کم</option>
              <option value="ratingDesc">بالاترین امتیاز</option>
              <option value="powerDesc">بیشترین توان</option>
            </select>
          </div>
        </div>

        {/* تعداد نتایج */}
        <div className="results-info">
          <i className="fas fa-cube"></i>
          <span>{filteredSystems.length} سیستم پیدا شد</span>
        </div>
      </div>

      {/* ========== لیست سیستم‌ها ========== */}
      <div className="systems-grid">
        {filteredSystems.map(system => (
          <div key={system.id} className="system-card">
            <div className="system-image">
              <img 
                src={getSystemImage(system)} 
                alt={system.name} 
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/400x300?text=بدون+عکس';
                }}
              />
              {system.badge && <span className="system-badge">{system.badge}</span>}
              <span className="system-rating">
                <i className="fas fa-star"></i> {system.rating || 0}
              </span>
            </div>

            <div className="system-info">
              <h3>{system.name}</h3>
              
              <div className="system-meta">
                <span><i className="fas fa-bolt"></i> {system.power || '—'}</span>
                <span><i className="fas fa-plug"></i> {system.voltage || '—'}</span>
                <span><i className="fas fa-shield-alt"></i> {system.warranty || '—'}</span>
              </div>

              <p className="system-description">{system.description || 'توضیحاتی موجود نیست'}</p>

              {/* مشخصات فنی */}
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

              {/* مناسب برای */}
              {system.suitablefor && Object.keys(system.suitablefor).length > 0 && (
                <div className="system-suitable">
                  <i className="fas fa-check-circle"></i>
                  <span>مناسب برای: {
                    Object.values(system.suitablefor).join('، ')
                  }</span>
                </div>
              )}

              {/* قیمت */}
              <div className="system-price">
                {system.discount ? (
                  <>
                    <span className="old-price">{system.price?.toLocaleString()} افغانی</span>
                    <span className="price">{system.priceWithDiscount?.toLocaleString()} افغانی</span>
                    <span className="discount-badge">-{system.discount}</span>
                  </>
                ) : (
                  <span className="price">{system.price?.toLocaleString()} افغانی</span>
                )}
              </div>

              {/* دکمه‌ها */}
              <div className="system-actions">
                <button 
                  className="btn-details"
                  onClick={() => {
                    setSelectedSystem(system);
                    setShowModal(true);
                  }}
                >
                  <i className="fas fa-info-circle"></i>
                  جزئیات
                </button>
                
                <button 
                  className="btn-comment"
                  onClick={() => {
                    setSelectedSystem(system);
                    setShowCommentModal(true);
                  }}
                >
                  <i className="fas fa-comment"></i>
                  نظر
                </button>
                
                <button 
                  className="btn-whatsapp"
                  onClick={() => handleWhatsApp(system)}
                >
                  <i className="fab fa-whatsapp"></i>
                  سفارش
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ========== مودال جزئیات ========== */}
      {showModal && selectedSystem && (
        <div className="modal" onClick={() => setShowModal(false)}>
          <div className="modal-content large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedSystem.name}</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              {/* گالری تصاویر */}
              <div className="system-gallery">
                {selectedSystem.images && Object.values(selectedSystem.images).map((img, index) => (
                  <img key={index} src={img.url || img} alt={selectedSystem.name} />
                ))}
              </div>

              <div className="system-full-details">
                <div className="detail-row">
                  <span className="detail-label">نوع:</span>
                  <span className="detail-value">{selectedSystem.type}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">توان:</span>
                  <span className="detail-value">{selectedSystem.power}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">ولتاژ:</span>
                  <span className="detail-value">{selectedSystem.voltage}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">فرکانس:</span>
                  <span className="detail-value">{selectedSystem.frequency || '—'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">گارانتی:</span>
                  <span className="detail-value">{selectedSystem.warranty || '—'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">امتیاز:</span>
                  <span className="detail-value rating">
                    {'⭐'.repeat(Math.floor(selectedSystem.rating || 0))} ({selectedSystem.rating || 0})
                  </span>
                </div>
              </div>

              <div className="system-full-description">
                <h4>توضیحات:</h4>
                <p>{selectedSystem.fullDescription || selectedSystem.description || 'توضیحاتی موجود نیست'}</p>
              </div>

              {/* مشخصات فنی کامل */}
              {selectedSystem.specs && Object.keys(selectedSystem.specs).length > 0 && (
                <div className="system-specs-full">
                  <h4>مشخصات فنی:</h4>
                  <table>
                    <tbody>
                      {Object.entries(selectedSystem.specs).map(([key, value]) => (
                        <tr key={key}>
                          <td>{key}</td>
                          <td>{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button 
                className="btn-whatsapp"
                onClick={() => handleWhatsApp(selectedSystem)}
              >
                <i className="fab fa-whatsapp"></i>
                سفارش از طریق واتساپ
              </button>
              <button 
                className="btn-cancel"
                onClick={() => setShowModal(false)}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== مودال ثبت نظر ========== */}
      {showCommentModal && selectedSystem && (
        <div className="modal" onClick={() => setShowCommentModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>ثبت نظر برای {selectedSystem.name}</h3>
              <button className="close-btn" onClick={() => setShowCommentModal(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <form onSubmit={handleCommentSubmit}>
              <div className="form-group">
                <label>نام شما</label>
                <input
                  type="text"
                  required
                  value={commentForm.name}
                  onChange={(e) => setCommentForm({...commentForm, name: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>ایمیل (اختیاری)</label>
                <input
                  type="email"
                  value={commentForm.email}
                  onChange={(e) => setCommentForm({...commentForm, email: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>امتیاز</label>
                <div className="rating-input">
                  {[5,4,3,2,1].map(star => (
                    <label key={star}>
                      <input
                        type="radio"
                        name="rating"
                        value={star}
                        checked={commentForm.rating === star}
                        onChange={(e) => setCommentForm({...commentForm, rating: Number(e.target.value)})}
                      />
                      <i className="fas fa-star"></i>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>نظر شما</label>
                <textarea
                  rows="4"
                  required
                  value={commentForm.text}
                  onChange={(e) => setCommentForm({...commentForm, text: e.target.value})}
                ></textarea>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-submit">
                  ثبت نظر
                </button>
                <button type="button" className="btn-cancel" onClick={() => setShowCommentModal(false)}>
                  انصراف
                </button>
              </div>
            </form>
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

export default Systems;