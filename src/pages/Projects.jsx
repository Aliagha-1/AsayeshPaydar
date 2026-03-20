import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import './Projects.css';

function Projects() {
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);
  
  // فیلترها
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // مودال
  const [selectedProject, setSelectedProject] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // ========== توابع کمکی ==========
  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    
    // اگه timestamp آبجکت Firebase باشه
    if (timestamp && typeof timestamp === 'object' && timestamp.seconds) {
      const date = new Date(timestamp.seconds * 1000);
      return new Intl.DateTimeFormat('fa-IR').format(date);
    }
    
    // اگه string باشه
    if (typeof timestamp === 'string') {
      return timestamp;
    }
    
    return '';
  };

  const safeDisplay = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return value.toString();
    if (value && typeof value === 'object' && value.seconds) return formatDate(value);
    return '';
  };

  const getProductImage = (product) => {
    if (!product) return 'https://via.placeholder.com/600x400?text=بدون+عکس';
    
    if (product.image && typeof product.image === 'string') return product.image;
    if (product.image && product.image.url) return product.image.url;
    if (product.images) {
      if (Array.isArray(product.images)) {
        if (product.images[0]?.url) return product.images[0].url;
        if (typeof product.images[0] === 'string') return product.images[0];
      }
      if (product.images.url) return product.images.url;
    }
    return 'https://via.placeholder.com/600x400?text=بدون+عکس';
  };

  // ========== تابع دریافت عکس پروژه ==========
  const getProjectImages = (project) => {
    const images = [];
    
    // بررسی image1 تا image5
    for (let i = 1; i <= 5; i++) {
      const imageKey = `image${i}`;
      const captionKey = `image${i}_caption`;
      const isMainKey = `image${i}_isMain`;
      const orderKey = `image${i}_order`;
      const urlKey = `image${i}_url`;
      
      if (project[imageKey] && project[imageKey][urlKey]) {
        images.push({
          url: project[imageKey][urlKey],
          caption: project[imageKey][captionKey] || '',
          isMain: project[imageKey][isMainKey] || false,
          order: project[imageKey][orderKey] || i
        });
      } else if (project[urlKey]) {
        images.push({
          url: project[urlKey],
          caption: project[captionKey] || '',
          isMain: project[isMainKey] || false,
          order: project[orderKey] || i
        });
      }
    }
    
    images.sort((a, b) => a.order - b.order);
    return images;
  };

  const getMainImage = (project) => {
    const images = getProjectImages(project);
    const mainImage = images.find(img => img.isMain) || images[0];
    return mainImage?.url || 'https://via.placeholder.com/600x400?text=بدون+عکس';
  };

  // ========== گرفتن پروژه‌ها ==========
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'projects'));
        const projectsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setProjects(projectsData);
        setFilteredProjects(projectsData);
      } catch (error) {
        console.error('خطا:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  // ========== فیلتر و جستجو ==========
  useEffect(() => {
    let result = [...projects];
    
    if (searchTerm) {
      result = result.filter(p => 
        p.name?.includes(searchTerm) || 
        p.location?.includes(searchTerm) ||
        p.description?.includes(searchTerm)
      );
    }
    
    if (selectedType !== 'all') {
      result = result.filter(p => p.type === selectedType);
    }
    
    if (selectedStatus !== 'all') {
      result = result.filter(p => p.status === selectedStatus);
    }
    
    setFilteredProjects(result);
  }, [projects, selectedType, selectedStatus, searchTerm]);

  // ========== تشخیص اسکرول ==========
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleWhatsApp = (project) => {
    const message = encodeURIComponent(
      `سلام، در مورد پروژه "${project.name}" اطلاعات بیشتر میخواهم.`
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
        <p>پروژه‌ها در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="projects-page">
      {/* هدر */}
      <div className="projects-header">
        <h1>کارهای ما</h1>
        <p>پروژه‌های موفق آسایش پایدار</p>
        
        {/* فیلترها */}
        <div className="filter-bar">
          <div className="search-box">
            <i className="fas fa-search"></i>
            <input
              type="text"
              placeholder="جستجوی پروژه..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <select 
              value={selectedType} 
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="all">همه پروژه‌ها</option>
              <option value="solar">سولر سیستم</option>
              <option value="water">واتر پمپ</option>
              <option value="hybrid">سیستم ترکیبی</option>
            </select>

            <select 
              value={selectedStatus} 
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="completed">تکمیل شده</option>
              <option value="ongoing">در حال اجرا</option>
            </select>
          </div>
        </div>
      </div>

      {/* گرید پروژه‌ها */}
      <div className="projects-grid">
        {filteredProjects.map((project, index) => (
          <div 
            key={project.id} 
            className="project-card"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            {/* تصویر */}
            <div className="project-image">
              <img 
                src={getMainImage(project)} 
                alt={project.name || ''}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/600x400?text=بدون+عکس';
                }}
              />
              <span className={`project-status ${project.status?.toLowerCase()}`}>
                {project.status === 'completed' ? 'تکمیل شده' : 
                 project.status === 'ongoing' ? 'در حال اجرا' : 'تکمیل شده'}
              </span>
            </div>

            {/* محتوا */}
            <div className="project-content">
              <h3>{project.name || 'بدون نام'}</h3>
              
              <div className="project-meta">
                {project.location && (
                  <span><i className="fas fa-map-marker-alt"></i> {safeDisplay(project.location)}</span>
                )}
                {project.power && (
                  <span><i className="fas fa-bolt"></i> {safeDisplay(project.power)}</span>
                )}
                {project.startDate && (
                  <span><i className="fas fa-calendar"></i> {formatDate(project.startDate)}</span>
                )}
              </div>

              <p className="project-desc">{project.description || ''}</p>

              {/* محصولات استفاده شده */}
              {project.usedProducts && project.usedProducts.length > 0 && (
                <div className="project-products">
                  {project.usedProducts.slice(0, 3).map((product, i) => (
                    <span key={i} className="product-tag">
                      {product.name || product}
                    </span>
                  ))}
                  {project.usedProducts.length > 3 && (
                    <span className="product-tag more">+{project.usedProducts.length - 3}</span>
                  )}
                </div>
              )}

              {/* مهندسین */}
              {project.engineers && project.engineers.length > 0 && (
                <div className="project-engineers">
                  <i className="fas fa-users"></i>
                  <span>
                    {project.engineers.map(e => e.name || e).join('، ')}
                  </span>
                </div>
              )}

              {/* قیمت */}
              {project.price && (
                <div className="project-price">
                  <strong>
                    {project.price.type === 'fixed' && project.price.amount
                      ? `${project.price.amount.toLocaleString()} افغانی`
                      : 'قیمت توافقی'}
                  </strong>
                </div>
              )}

              {/* دکمه‌ها */}
              <div className="project-actions">
                <button 
                  className="btn-details"
                  onClick={() => {
                    setSelectedProject(project);
                    setShowModal(true);
                  }}
                >
                  <i className="fas fa-info-circle"></i>
                  جزئیات بیشتر
                </button>
                <button 
                  className="btn-whatsapp"
                  onClick={() => handleWhatsApp(project)}
                >
                  <i className="fab fa-whatsapp"></i>
                  مشاوره
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* مودال جزئیات پروژه */}
      {showModal && selectedProject && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowModal(false)}>
              <i className="fas fa-times"></i>
            </button>

            {/* گالری تصاویر */}
            <div className="modal-gallery">
              {getProjectImages(selectedProject).map((img, index) => (
                <img 
                  key={index}
                  src={img.url}
                  alt={img.caption || selectedProject.name || ''}
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/600x400?text=بدون+عکس';
                  }}
                />
              ))}
            </div>

            {/* اطلاعات پروژه */}
            <div className="modal-info">
              <h2>{selectedProject.name || 'بدون نام'}</h2>
              
              <div className="modal-meta">
                {selectedProject.location && (
                  <span><i className="fas fa-map-marker-alt"></i> {safeDisplay(selectedProject.location)}</span>
                )}
                {selectedProject.power && (
                  <span><i className="fas fa-bolt"></i> {safeDisplay(selectedProject.power)}</span>
                )}
                {selectedProject.startDate && (
                  <span><i className="fas fa-calendar"></i> شروع: {formatDate(selectedProject.startDate)}</span>
                )}
                {selectedProject.endDate && (
                  <span><i className="fas fa-calendar-check"></i> پایان: {formatDate(selectedProject.endDate)}</span>
                )}
              </div>

              <div className="modal-section">
                <h3>📝 توضیحات پروژه</h3>
                <p>{selectedProject.fullDescription || selectedProject.description || ''}</p>
              </div>

              {/* محصولات استفاده شده */}
              {selectedProject.usedProducts && selectedProject.usedProducts.length > 0 && (
                <div className="modal-section">
                  <h3>🔧 محصولات استفاده شده</h3>
                  <div className="products-list">
                    {selectedProject.usedProducts.map((product, i) => (
                      <div key={i} className="product-item">
                        <span className="product-name">{product.name || product}</span>
                        {product.quantity && (
                          <span className="product-quantity">تعداد: {product.quantity}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* مهندسین */}
              {selectedProject.engineers && selectedProject.engineers.length > 0 && (
                <div className="modal-section">
                  <h3>👷 مهندسین پروژه</h3>
                  <div className="engineers-list">
                    {selectedProject.engineers.map((eng, i) => (
                      <div key={i} className="engineer-item">
                        <i className="fas fa-user-tie"></i>
                        <div>
                          <strong>{eng.name || eng}</strong>
                          {eng.role && <span>{eng.role}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* چالش‌ها و دستاوردها */}
              {selectedProject.challenges && (
                <div className="modal-section">
                  <h3>⚠️ چالش‌ها</h3>
                  <p>{selectedProject.challenges}</p>
                </div>
              )}

              {selectedProject.achievement && (
                <div className="modal-section">
                  <h3>🏆 دستاوردها</h3>
                  <p>{selectedProject.achievement}</p>
                </div>
              )}

              {/* قیمت */}
              {selectedProject.price && (
                <div className="modal-price">
                  <span>هزینه پروژه:</span>
                  <strong>
                    {selectedProject.price.type === 'fixed' && selectedProject.price.amount
                      ? `${selectedProject.price.amount.toLocaleString()} افغانی`
                      : 'توافقی'}
                  </strong>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button 
                className="btn-whatsapp large"
                onClick={() => handleWhatsApp(selectedProject)}
              >
                <i className="fab fa-whatsapp"></i>
                مشاوره و اطلاعات بیشتر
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

export default Projects;