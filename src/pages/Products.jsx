import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import './Products.css';

function Products() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);
  
  // فیلترها
  const [selectedType, setSelectedType] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [searchTerm, setSearchTerm] = useState('');
  
  // مودال
  const [showQuickView, setShowQuickView] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // گرفتن محصولات
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'products'));
        const productsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        console.log('محصولات:', productsData);
        setProducts(productsData);
        setFilteredProducts(productsData);
      } catch (error) {
        console.error('خطا:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  // فیلتر و مرتب‌سازی
  useEffect(() => {
    let result = [...products];
    
    if (searchTerm) {
      result = result.filter(p => 
        p.name?.includes(searchTerm) || 
        p.description?.includes(searchTerm)
      );
    }
    
    if (selectedType !== 'all') {
      result = result.filter(p => p.type === selectedType);
    }
    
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
      default: break;
    }
    
    setFilteredProducts(result);
  }, [products, selectedType, sortBy, searchTerm]);

  // تشخیص اسکرول
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleWhatsApp = (product) => {
    const message = encodeURIComponent(
      `سلام، در مورد محصول ${product.name} اطلاعات بیشتر میخواهم.`
    );
    window.open(`https://wa.me/93777950738?text=${message}`, '_blank');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ========== تابع دریافت عکس (پشتیبانی از همه فرمت‌ها) ==========
  const getProductImage = (product) => {
    // اگه images آرایه باشه
    if (Array.isArray(product.images) && product.images.length > 0) {
      if (product.images[0]?.url) return product.images[0].url;
      if (typeof product.images[0] === 'string') return product.images[0];
    }
    
    // اگه images آبجکت باشه (با کلیدهای 0,1,2)
    if (product.images && typeof product.images === 'object') {
      const firstKey = Object.keys(product.images)[0];
      if (firstKey && product.images[firstKey]?.url) {
        return product.images[firstKey].url;
      }
    }
    
    // اگه image مستقیم باشه
    if (product.image) {
      if (typeof product.image === 'string') return product.image;
      if (product.image.url) return product.image.url;
    }
    
    return 'https://via.placeholder.com/400x300?text=بدون+عکس';
  };

  // ========== تابع دریافت همه تصاویر محصول برای گالری ==========
  const getProductImages = (product) => {
    const images = [];
    
    // اگه images آرایه باشه
    if (Array.isArray(product.images) && product.images.length > 0) {
      product.images.forEach((img, index) => {
        if (typeof img === 'string') {
          images.push({ url: img, caption: `تصویر ${index + 1}` });
        } else if (img?.url) {
          images.push({ url: img.url, caption: img.caption || `تصویر ${index + 1}` });
        }
      });
    }
    
    // اگه images آبجکت باشه (با کلیدهای 0,1,2)
    if (product.images && typeof product.images === 'object' && !Array.isArray(product.images)) {
      Object.values(product.images).forEach((img, index) => {
        if (img?.url) {
          images.push({ url: img.url, caption: img.caption || `تصویر ${index + 1}` });
        }
      });
    }
    
    // اگه image مستقیم باشه
    if (product.image && images.length === 0) {
      if (typeof product.image === 'string') {
        images.push({ url: product.image, caption: 'تصویر محصول' });
      } else if (product.image.url) {
        images.push({ url: product.image.url, caption: product.image.caption || 'تصویر محصول' });
      }
    }
    
    return images;
  };

  // ========== تابع دریافت مشخصات فنی کامل ==========
  const getSpecs = (product) => {
    const specs = [];
    
    // مشخصات عمومی
    if (product.power) specs.push({ icon: 'fa-bolt', label: 'توان', value: product.power + (product.powerUnit || ' وات') });
    if (product.voltage) specs.push({ icon: 'fa-plug', label: 'ولتاژ', value: product.voltage + ' ولت' });
    if (product.capacity) specs.push({ icon: 'fa-battery-full', label: 'ظرفیت', value: product.capacity + ' آمپر' });
    if (product.company) specs.push({ icon: 'fa-building', label: 'شرکت', value: product.company });
    if (product.country) specs.push({ icon: 'fa-globe', label: 'کشور', value: product.country });
    if (product.warranty) specs.push({ icon: 'fa-shield-alt', label: 'گارانتی', value: product.warranty });
    
    // مشخصات پمپ
    if (product.flowRate) specs.push({ icon: 'fa-tint', label: 'دبی', value: product.flowRate + ' لیتر/ثانیه' });
    if (product.maxDepth) specs.push({ icon: 'fa-water', label: 'حداکثر عمق', value: product.maxDepth + ' متر' });
    if (product.maxHead) specs.push({ icon: 'fa-arrow-up', label: 'هد', value: product.maxHead + ' متر' });
    if (product.diameter) specs.push({ icon: 'fa-ruler', label: 'قطر', value: product.diameter });
    if (product.powerType) specs.push({ icon: 'fa-bolt', label: 'نوع برق', value: product.powerType });
    
    // مشخصات سیم و کابل
    if (product.cableGauge) specs.push({ icon: 'fa-ruler', label: 'ضخامت', value: product.cableGauge + ' میلی‌متر' });
    if (product.conductorMaterial) specs.push({ icon: 'fa-cube', label: 'هادی', value: product.conductorMaterial });
    if (product.insulationMaterial) specs.push({ icon: 'fa-shield', label: 'عایق', value: product.insulationMaterial });
    if (product.maxVoltage) specs.push({ icon: 'fa-bolt', label: 'حداکثر ولتاژ', value: product.maxVoltage + ' ولت' });
    if (product.waterproof) specs.push({ icon: 'fa-tint', label: 'ضد آب', value: 'بله' });
    
    // مشخصات باتری
    if (product.cycleLife) specs.push({ icon: 'fa-redo', label: 'چرخه عمر', value: product.cycleLife });
    if (product.batteryType) specs.push({ icon: 'fa-battery', label: 'نوع باتری', value: product.batteryType });
    if (product.acidType) specs.push({ icon: 'fa-flask', label: 'نوع اسید', value: product.acidType });
    if (product.weight) specs.push({ icon: 'fa-weight', label: 'وزن', value: product.weight + ' کیلوگرم' });
    
    // مشخصات اینورتر
    if (product.inverterType) specs.push({ icon: 'fa-wave-square', label: 'نوع اینورتر', value: product.inverterType });
    if (product.frequency) specs.push({ icon: 'fa-wave-square', label: 'فرکانس', value: product.frequency });
    
    // مشخصات لامپ
    if (product.color) specs.push({ icon: 'fa-palette', label: 'رنگ نور', value: product.color });
    if (product.lifespan) specs.push({ icon: 'fa-clock', label: 'عمر مفید', value: product.lifespan });
    
    // مشخصات مواد شیمیایی
    if (product.volume) specs.push({ icon: 'fa-flask', label: 'حجم', value: product.volume + ' لیتر' });
    if (product.purity) specs.push({ icon: 'fa-percent', label: 'خلوص', value: product.purity });
    
    return specs;
  };

  // ========== تابع دریافت برچسب نوع محصول ==========
  const getTypeLabel = (type) => {
    const types = {
      'solar': 'سولر',
      'battery': 'باتری',
      'inverter': 'اینورتر',
      'pump': 'واتر پمپ',
      'cable': 'سیم و کابل',
      'lighting': 'لامپ',
      'controller': 'شارژ کنترلر',
      'chemical': 'مواد شیمیایی'
    };
    return types[type] || type;
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>محصولات در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="products-page">
      {/* هدر و فیلتر یکپارچه */}
      <div className="products-header">
        <h1>محصولات</h1>
        <p>انرژی پاک با کیفیت برتر</p>
        
        <div className="filter-bar">
          <div className="search-box">
            <i className="fas fa-search"></i>
            <input
              type="text"
              placeholder="جستجوی محصول..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <select 
              value={selectedType} 
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="all">همه محصولات</option>
              <option value="solar">سولر</option>
              <option value="battery">باتری</option>
              <option value="inverter">اینورتر</option>
              <option value="pump">واتر پمپ</option>
              <option value="cable">سیم و کابل</option>
              <option value="lighting">لامپ</option>
              <option value="controller">شارژ کنترلر</option>
              <option value="chemical">مواد شیمیایی</option>
            </select>

            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="default">مرتب‌سازی</option>
              <option value="priceAsc">قیمت: کم به زیاد</option>
              <option value="priceDesc">قیمت: زیاد به کم</option>
              <option value="ratingDesc">بالاترین امتیاز</option>
            </select>
          </div>
        </div>
      </div>

      {/* گرید محصولات */}
      <div className="products-grid">
        {filteredProducts.map(product => (
          <div key={product.id} className="product-card">
            <div className="product-image">
              <img 
                src={getProductImage(product)} 
                alt={product.name}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/400x300?text=بدون+عکس';
                }}
              />
              {product.badge && (
                <span className="product-badge">{product.badge}</span>
              )}
              {product.rating && (
                <span className="product-rating">
                  <i className="fas fa-star"></i> {product.rating}
                </span>
              )}
              <span className="product-type-badge">{getTypeLabel(product.type)}</span>
            </div>

            <div className="product-content">
              <h3>{product.name || 'بدون نام'}</h3>
              <p className="product-desc">{product.description || ''}</p>

              {/* مشخصات محصول */}
              <div className="product-specs">
                {getSpecs(product).slice(0, 3).map((spec, index) => (
                  <span key={index} title={spec.label}>
                    <i className={`fas ${spec.icon}`}></i> {spec.value}
                  </span>
                ))}
                {getSpecs(product).length > 3 && (
                  <span className="more-specs">+{getSpecs(product).length - 3}</span>
                )}
              </div>

              {/* قیمت */}
              <div className="product-price">
                <span className="price">{product.price?.toLocaleString()} افغانی</span>
                {product.discount > 0 && (
                  <span className="discount-badge">-{product.discount}٪</span>
                )}
              </div>

              {/* دکمه‌ها */}
              <div className="product-actions">
                <button 
                  className="btn-quickview"
                  onClick={() => {
                    setSelectedProduct(product);
                    setCurrentImageIndex(0);
                    setShowQuickView(true);
                  }}
                >
                  <i className="fas fa-eye"></i>
                  مشاهده سریع
                </button>
                <button 
                  className="btn-whatsapp"
                  onClick={() => handleWhatsApp(product)}
                >
                  <i className="fab fa-whatsapp"></i>
                  سفارش
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* مودال مشاهده سریع با گالری تصاویر */}
      {showQuickView && selectedProduct && (
        <div className="modal-overlay" onClick={() => setShowQuickView(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowQuickView(false)}>
              <i className="fas fa-times"></i>
            </button>
            
            <div className="modal-grid">
              <div className="modal-images-section">
                {/* گالری تصاویر با قابلیت اسلاید */}
                <div className="modal-main-image">
                  {(() => {
                    const images = getProductImages(selectedProduct);
                    if (images.length > 0) {
                      return (
                        <img 
                          src={images[currentImageIndex]?.url} 
                          alt={images[currentImageIndex]?.caption || selectedProduct.name}
                          onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/400x300?text=بدون+عکس';
                          }}
                        />
                      );
                    }
                    return (
                      <img 
                        src="https://via.placeholder.com/400x300?text=بدون+عکس" 
                        alt="بدون عکس"
                      />
                    );
                  })()}
                </div>

                {/* تصاویر کوچک (thumbnails) */}
                {getProductImages(selectedProduct).length > 1 && (
                  <div className="modal-thumbnails">
                    {getProductImages(selectedProduct).map((img, index) => (
                      <div 
                        key={index} 
                        className={`thumbnail ${currentImageIndex === index ? 'active' : ''}`}
                        onClick={() => setCurrentImageIndex(index)}
                      >
                        <img src={img.url} alt={img.caption} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="modal-info">
                <h2>{selectedProduct.name}</h2>
                <p className="modal-type">{getTypeLabel(selectedProduct.type)}</p>
                <p className="modal-desc">{selectedProduct.fullDescription || selectedProduct.description}</p>
                
                {/* مشخصات فنی در مودال */}
                <div className="modal-specs">
                  {getSpecs(selectedProduct).map((spec, index) => (
                    <div key={index} className="spec-item">
                      <i className={`fas ${spec.icon}`}></i>
                      <span>{spec.label}:</span>
                      <strong>{spec.value}</strong>
                    </div>
                  ))}
                </div>

                {/* مشخصات اضافی از specs */}
                {selectedProduct.specs && Object.keys(selectedProduct.specs).length > 0 && (
                  <div className="modal-extra-specs">
                    <h4>مشخصات فنی اضافی</h4>
                    {Object.entries(selectedProduct.specs).map(([key, value]) => (
                      <div key={key} className="extra-spec-item">
                        <span>{key}:</span>
                        <strong>{value}</strong>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* قیمت در مودال */}
                <div className="modal-price">
                  <span>قیمت:</span>
                  <strong>{selectedProduct.price?.toLocaleString()} افغانی</strong>
                  {selectedProduct.discount > 0 && (
                    <span className="modal-discount">-{selectedProduct.discount}٪ تخفیف</span>
                  )}
                </div>

                {/* گارانتی */}
                {selectedProduct.warranty && (
                  <div className="modal-warranty">
                    <i className="fas fa-shield-alt"></i>
                    گارانتی: {selectedProduct.warranty}
                  </div>
                )}
                
                <button 
                  className="btn-whatsapp large"
                  onClick={() => handleWhatsApp(selectedProduct)}
                >
                  <i className="fab fa-whatsapp"></i>
                  سفارش از طریق واتساپ
                </button>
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

export default Products;