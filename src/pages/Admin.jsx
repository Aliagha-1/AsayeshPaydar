import React, { useState, useEffect } from 'react';
import { db } from '../firebase/config';
import { auth } from '../firebase/config';
import { 
  collection, getDocs, addDoc, updateDoc, deleteDoc, doc, 
  query, where 
} from 'firebase/firestore';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { uploadToImgBB } from '../services/upload';
import './Admin.css';

function Admin() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [adminData, setAdminData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [selectedCollection, setSelectedCollection] = useState('products');
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState({});
  const [chatPrompt, setChatPrompt] = useState('');
  
  // داده‌های کالکشن‌ها
  const [collectionData, setCollectionData] = useState({});

  // فرم لاگین
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });

  // ========== لاگین ==========
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, loginForm.email, loginForm.password);
      setUser(userCredential.user);
      
      const adminQuery = query(collection(db, 'admins'), where('email', '==', loginForm.email));
      const adminSnap = await getDocs(adminQuery);
      
      if (!adminSnap.empty) {
        setAdminData({ id: adminSnap.docs[0].id, ...adminSnap.docs[0].data() });
        setLoggedIn(true);
        fetchCollectionData('products');
      } else {
        alert('ادمین پیدا نشد');
      }
    } catch (error) {
      alert('ایمیل یا رمز عبور اشتباه است');
      console.error(error);
    }
    setLoading(false);
  };

  // ========== خروج ==========
  const handleLogout = async () => {
    await signOut(auth);
    setLoggedIn(false);
  };

  // ========== دریافت داده‌های یک کالکشن ==========
  const fetchCollectionData = async (collectionName) => {
    setLoading(true);
    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      const items = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCollectionData(prev => ({ ...prev, [collectionName]: items }));
    } catch (error) {
      console.error('خطا در دریافت:', error);
    }
    setLoading(false);
  };

  // ========== آپلود عکس با ImgBB ==========
  const handleImageUpload = async (e, fieldPath) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    
    // پیش‌نمایش
    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(prev => ({ ...prev, [fieldPath]: event.target.result }));
    };
    reader.readAsDataURL(file);
    
    try {
      const result = await uploadToImgBB(file);
      if (result) {
        // به‌روزرسانی فرم‌دیتا بر اساس مسیر فیلد
        // مسیر می‌تواند مثلاً "images.0.url" یا "image1.image1_url" باشد
        const pathParts = fieldPath.split('.');
        let newData = { ...formData };
        let current = newData;
        for (let i = 0; i < pathParts.length - 1; i++) {
          if (!current[pathParts[i]]) current[pathParts[i]] = {};
          current = current[pathParts[i]];
        }
        current[pathParts[pathParts.length - 1]] = result.url;
        setFormData(newData);
        alert('✅ عکس آپلود شد');
      }
    } catch (error) {
      alert('❌ خطا در آپلود');
    }
    setUploadingImage(false);
  };

  // ========== تغییر کالکشن ==========
  useEffect(() => {
    if (loggedIn && selectedCollection) {
      fetchCollectionData(selectedCollection);
    }
  }, [selectedCollection, loggedIn]);

  // ========== ذخیره/ویرایش ==========
  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const cleanData = {};
      Object.keys(formData).forEach(key => {
        if (formData[key] !== undefined && formData[key] !== null && formData[key] !== '') {
          cleanData[key] = formData[key];
        }
      });

      if (editingItem) {
        await updateDoc(doc(db, selectedCollection, editingItem.id), cleanData);
        alert('✅ ویرایش شد');
      } else {
        if (selectedCollection === 'about_us' || selectedCollection === 'contact_info' || selectedCollection === 'home_slider') {
          alert('❌ این بخش فقط ویرایش دارد');
          setShowForm(false);
          return;
        }
        await addDoc(collection(db, selectedCollection), {
          ...cleanData,
          createdAt: new Date().toISOString()
        });
        alert('✅ اضافه شد');
      }
      setShowForm(false);
      setEditingItem(null);
      setFormData({});
      setImagePreview({});
      fetchCollectionData(selectedCollection);
    } catch (error) {
      console.error('خطا:', error);
      alert('❌ خطا در ذخیره');
    }
  };

  // ========== حذف ==========
  const handleDelete = async (id) => {
    if (selectedCollection === 'about_us' || selectedCollection === 'contact_info' || selectedCollection === 'home_slider') {
      alert('❌ این بخش قابل حذف نیست');
      return;
    }
    if (!window.confirm('⚠️ مطمئنید؟')) return;
    try {
      await deleteDoc(doc(db, selectedCollection, id));
      alert('✅ حذف شد');
      fetchCollectionData(selectedCollection);
    } catch (error) {
      alert('❌ خطا');
    }
  };

  // ========== ویرایش ==========
  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData(item);
    setShowForm(true);
  };

  // ========== دریافت فیلدهای یک آیتم ==========
  const getFields = (item) => {
    return Object.keys(item).filter(key => 
      key !== 'id' && key !== 'createdAt' && key !== 'updatedAt' && key !== 'timestamp'
    );
  };

  // ========== فرمت تاریخ ==========
  const formatDateForInput = (dateValue) => {
    if (!dateValue) return '';
    if (typeof dateValue === 'string') return dateValue.split('T')[0];
    return '';
  };

  // ========== ارسال پرامپت به جمینای (شبیه‌سازی) ==========
  const handleSendPrompt = () => {
    if (!chatPrompt.trim()) {
      alert('لطفاً پرامپت را وارد کنید');
      return;
    }
    // اینجا می‌توانید API جمینای را فراخوانی کنید
    alert('پرامپت برای جمینای ارسال شد (شبیه‌سازی)');
  };

  // ========== فرم لاگین ==========
  if (!loggedIn) {
    return (
      <div className="admin-login-page">
        <div className="login-container">
          <div className="login-header">
            <i className="fas fa-solar-panel"></i>
            <h2>پنل مدیریت آسایش پایدار</h2>
          </div>
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>ایمیل</label>
              <input type="email" value={loginForm.email} onChange={e => setLoginForm({...loginForm, email: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>رمز عبور</label>
              <input type="password" value={loginForm.password} onChange={e => setLoginForm({...loginForm, password: e.target.value})} required />
            </div>
            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? 'در حال ورود...' : 'ورود'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ========== لیست ۹ کالکشن اصلی ==========
  const collections = [
    { id: 'products', name: 'محصولات', icon: 'fa-boxes', canAdd: true, canDelete: true },
    { id: 'projects', name: 'پروژه‌ها', icon: 'fa-briefcase', canAdd: true, canDelete: true },
    { id: 'services', name: 'خدمات', icon: 'fa-tools', canAdd: true, canDelete: true },
    { id: 'systems', name: 'سیستم‌ها', icon: 'fa-cogs', canAdd: true, canDelete: true },
    { id: 'faq', name: 'سوالات متداول', icon: 'fa-question-circle', canAdd: true, canDelete: true },
    { id: 'about_us', name: 'درباره ما', icon: 'fa-info-circle', canAdd: false, canDelete: false },
    { id: 'contact_info', name: 'ارتباط با ما', icon: 'fa-phone-alt', canAdd: false, canDelete: false },
    { id: 'home_slider', name: 'اسلایدر اصلی', icon: 'fa-images', canAdd: false, canDelete: false },
    { id: 'admins', name: 'ادمین‌ها', icon: 'fa-users-cog', canAdd: true, canDelete: true }
  ];

  return (
    <div className="admin-panel">
      {/* هدر */}
      <header className="admin-header">
        <div className="header-left">
          <button className="menu-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <i className="fas fa-bars"></i>
          </button>
          <i className="fas fa-solar-panel"></i>
          <h1>پنل مدیریت</h1>
        </div>
        <div className="header-right">
          <div className="admin-info">
            <i className="fas fa-user-shield"></i>
            <div>
              <span className="admin-name">{adminData?.name || 'ادمین'}</span>
              <span className="admin-role">{adminData?.role === 'super' ? 'ادمین ارشد' : 'ادمین'}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <i className="fas fa-sign-out-alt"></i> خروج
          </button>
        </div>
      </header>

      {/* منوی موبایل */}
      <div className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
        <button onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}>داشبورد</button>
        {collections.map(col => (
          <button key={col.id} onClick={() => { setActiveTab('collection'); setSelectedCollection(col.id); setMobileMenuOpen(false); }}>
            <i className={`fas ${col.icon}`}></i> {col.name}
          </button>
        ))}
        <button onClick={() => { setActiveTab('chatPrompt'); setMobileMenuOpen(false); }}>پرامپت چت بات</button>
      </div>

      {/* نوار کناری */}
      <div className="admin-sidebar">
        <button className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
          <i className="fas fa-chart-pie"></i> <span>داشبورد</span>
        </button>
        <div className="sidebar-category">مدیریت محتوا</div>
        {collections.map(col => (
          <button key={col.id} className={`sidebar-item ${activeTab === 'collection' && selectedCollection === col.id ? 'active' : ''}`} onClick={() => { setActiveTab('collection'); setSelectedCollection(col.id); }}>
            <i className={`fas ${col.icon}`}></i> <span>{col.name}</span>
            <span className="badge">{collectionData[col.id]?.length || 0}</span>
          </button>
        ))}
        <div className="sidebar-category">تنظیمات ویژه</div>
        <button className={`sidebar-item ${activeTab === 'chatPrompt' ? 'active' : ''}`} onClick={() => setActiveTab('chatPrompt')}>
          <i className="fas fa-robot"></i> <span>پرامپت چت بات</span>
        </button>
      </div>

      {/* محتوای اصلی */}
      <div className="admin-content">
        {loading && <div className="loading"><i className="fas fa-spinner fa-spin"></i><p>بارگذاری...</p></div>}

        {/* ========== داشبورد ========== */}
        {activeTab === 'dashboard' && !loading && (
          <div className="dashboard">
            <h2><i className="fas fa-chart-line"></i> داشبورد</h2>
            <div className="stats-grid">
              {collections.map(col => (
                <div key={col.id} className="stat-card">
                  <i className={`fas ${col.icon}`}></i>
                  <div>
                    <span className="stat-value">{collectionData[col.id]?.length || 0}</span>
                    <span className="stat-label">{col.name}</span>
                  </div>
                </div>
              ))}
            </div>
            {/* چارت */}
            <div className="chart-container">
              <h3>توزیع محتوا</h3>
              <div className="chart-bars">
                {collections.map(col => {
                  const count = collectionData[col.id]?.length || 0;
                  const max = Math.max(...collections.map(c => collectionData[c.id]?.length || 0)) || 1;
                  const percent = (count / max) * 100;
                  return (
                    <div key={col.id} className="chart-bar-item">
                      <span className="chart-bar-label">{col.name}</span>
                      <div className="chart-bar-container">
                        <div className="chart-bar-fill" style={{ width: `${percent}%` }}>
                          <span className="chart-bar-value">{count}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            {/* آخرین فعالیت‌ها */}
            {collectionData.admin_logs && collectionData.admin_logs.length > 0 && (
              <div className="recent-activities">
                <h3>آخرین فعالیت‌ها</h3>
                <div className="activities-list">
                  {collectionData.admin_logs.slice(0, 10).map(log => (
                    <div key={log.id} className="activity-item">
                      <i className={`fas fa-${log.action === 'add' ? 'plus-circle' : log.action === 'edit' ? 'edit' : 'trash'}`}></i>
                      <div>
                        <p><strong>{log.adminName}</strong> - {log.details || log.action}</p>
                        <small>{log.timestamp ? new Date(log.timestamp).toLocaleString('fa-IR') : '-'}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========== پرامپت چت بات ========== */}
        {activeTab === 'chatPrompt' && (
          <div className="chat-prompt-section">
            <h2><i className="fas fa-robot"></i> پرامپت جمینای</h2>
            <textarea
              value={chatPrompt}
              onChange={e => setChatPrompt(e.target.value)}
              placeholder="پرامپت خود را وارد کنید..."
              rows={6}
            />
            <button className="save-prompt-btn" onClick={handleSendPrompt}>
              <i className="fas fa-paper-plane"></i> ارسال به جمینای
            </button>
          </div>
        )}

        {/* ========== مدیریت کالکشن ========== */}
        {activeTab === 'collection' && !loading && (
          <div className="collection-management">
            <div className="collection-header">
              <h2><i className={`fas ${collections.find(c => c.id === selectedCollection)?.icon}`}></i> {collections.find(c => c.id === selectedCollection)?.name}</h2>
              {collections.find(c => c.id === selectedCollection)?.canAdd && (
                <button className="add-btn" onClick={() => { setEditingItem(null); setFormData({}); setImagePreview({}); setShowForm(true); }}>
                  <i className="fas fa-plus"></i> افزودن جدید
                </button>
              )}
            </div>
            <div className="search-bar">
              <i className="fas fa-search"></i>
              <input type="text" placeholder="جستجو..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <div className="table-responsive">
              <table className="items-table">
                <thead>
                  <tr><th>#</th><th>شناسه</th><th>نام/عنوان</th><th>وضعیت</th><th>تاریخ</th><th>فیلدها</th><th>عملیات</th></tr>
                </thead>
                <tbody>
                  {collectionData[selectedCollection]?.filter(item => !searchTerm || JSON.stringify(item).toLowerCase().includes(searchTerm.toLowerCase()))
                    .map((item, index) => {
                      const fields = getFields(item);
                      const col = collections.find(c => c.id === selectedCollection);
                      return (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td className="item-id">{item.id.substring(0,8)}...</td>
                          <td className="item-title"><strong>{item.name || item.title || item.companyName || item.question || 'بدون نام'}</strong></td>
                          <td>{item.isActive !== undefined && <span className={`status-badge ${item.isActive ? 'active' : 'inactive'}`}>{item.isActive ? 'فعال' : 'غیرفعال'}</span>}</td>
                          <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString('fa-IR') : '-'}</td>
                          <td className="fields-list">{fields.slice(0,3).map(f => <span key={f} className="field-tag">{f}</span>)}</td>
                          <td>
                            <button className="action-btn edit" onClick={() => handleEdit(item)}><i className="fas fa-edit"></i></button>
                            {col?.canDelete && <button className="action-btn delete" onClick={() => handleDelete(item.id)}><i className="fas fa-trash"></i></button>}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ========== مودال فرم ========== */}
      {showForm && (
        <div className="modal" onClick={() => setShowForm(false)}>
          <div className="modal-content large" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingItem ? 'ویرایش' : 'افزودن'} - {collections.find(c => c.id === selectedCollection)?.name}</h3>
              <button className="close-btn" onClick={() => setShowForm(false)}><i className="fas fa-times"></i></button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSave}>
                {/* ===== محصولات ===== */}
                {selectedCollection === 'products' && (
                  <>
                    <div className="form-group"><label>نام محصول *</label><input type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} required /></div>
                    <div className="form-row">
                      <div className="form-group"><label>نوع</label>
                        <select value={formData.type || 'solar'} onChange={e => setFormData({...formData, type: e.target.value})}>
                          <option value="solar">سولر</option><option value="battery">باتری</option><option value="inverter">اینورتر</option>
                          <option value="pump">پمپ</option><option value="cable">کابل</option><option value="lighting">لامپ</option>
                          <option value="controller">کنترلر</option><option value="chemical">شیمیایی</option>
                        </select>
                      </div>
                      <div className="form-group"><label>قیمت</label><input type="number" value={formData.price || ''} onChange={e => setFormData({...formData, price: parseInt(e.target.value) || 0})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>شرکت</label><input type="text" value={formData.company || ''} onChange={e => setFormData({...formData, company: e.target.value})} /></div>
                      <div className="form-group"><label>کشور</label><input type="text" value={formData.country || ''} onChange={e => setFormData({...formData, country: e.target.value})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>گارانتی</label><input type="text" value={formData.warranty || ''} onChange={e => setFormData({...formData, warranty: e.target.value})} /></div>
                      <div className="form-group"><label>موجودی</label><input type="number" value={formData.stock || ''} onChange={e => setFormData({...formData, stock: parseInt(e.target.value)})} /></div>
                    </div>
                    <div className="form-group"><label>توضیحات</label><textarea value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} rows="3" /></div>
                    
                    {/* فیلدهای اختصاصی */}
                    {formData.type === 'battery' && (
                      <>
                        <div className="form-row">
                          <div className="form-group"><label>ظرفیت (آمپر)</label><input type="number" value={formData.capacity || ''} onChange={e => setFormData({...formData, capacity: parseInt(e.target.value)})} /></div>
                          <div className="form-group"><label>نوع باتری</label><input type="text" value={formData.batteryType || ''} onChange={e => setFormData({...formData, batteryType: e.target.value})} /></div>
                        </div>
                        <div className="form-row">
                          <div className="form-group"><label>نوع اسید</label><input type="text" value={formData.acidType || ''} onChange={e => setFormData({...formData, acidType: e.target.value})} /></div>
                          <div className="form-group"><label>چرخه عمر</label><input type="number" value={formData.cycleLife || ''} onChange={e => setFormData({...formData, cycleLife: parseInt(e.target.value)})} /></div>
                        </div>
                      </>
                    )}
                    {formData.type === 'pump' && (
                      <div className="form-row">
                        <div className="form-group"><label>دبی (لیتر/ثانیه)</label><input type="number" value={formData.flowRate || ''} onChange={e => setFormData({...formData, flowRate: parseInt(e.target.value)})} /></div>
                        <div className="form-group"><label>حداکثر عمق</label><input type="number" value={formData.maxDepth || ''} onChange={e => setFormData({...formData, maxDepth: parseInt(e.target.value)})} /></div>
                      </div>
                    )}
                    {formData.type === 'cable' && (
                      <div className="form-row">
                        <div className="form-group"><label>ضخامت (میلی‌متر)</label><input type="number" value={formData.cableGauge || ''} onChange={e => setFormData({...formData, cableGauge: parseInt(e.target.value)})} /></div>
                        <div className="form-group checkbox"><label><input type="checkbox" checked={formData.waterproof || false} onChange={e => setFormData({...formData, waterproof: e.target.checked})} /> ضد آب</label></div>
                      </div>
                    )}
                    {formData.type === 'inverter' && (
                      <div className="form-row">
                        <div className="form-group"><label>نوع اینورتر</label><input type="text" value={formData.inverterType || ''} onChange={e => setFormData({...formData, inverterType: e.target.value})} /></div>
                        <div className="form-group"><label>فرکانس</label><input type="text" value={formData.frequency || ''} onChange={e => setFormData({...formData, frequency: e.target.value})} /></div>
                      </div>
                    )}
                    {formData.type === 'lighting' && (
                      <div className="form-row">
                        <div className="form-group"><label>رنگ نور</label><input type="text" value={formData.color || ''} onChange={e => setFormData({...formData, color: e.target.value})} /></div>
                        <div className="form-group"><label>عمر مفید</label><input type="text" value={formData.lifespan || ''} onChange={e => setFormData({...formData, lifespan: e.target.value})} /></div>
                      </div>
                    )}
                    {formData.type === 'chemical' && (
                      <div className="form-row">
                        <div className="form-group"><label>حجم (لیتر)</label><input type="number" value={formData.volume || ''} onChange={e => setFormData({...formData, volume: parseInt(e.target.value)})} /></div>
                        <div className="form-group"><label>خلوص</label><input type="text" value={formData.purity || ''} onChange={e => setFormData({...formData, purity: e.target.value})} /></div>
                      </div>
                    )}
                    
                    {/* مشخصات فنی */}
                    <div className="form-group">
                      <label>مشخصات فنی (specs)</label>
                      <div className="form-row">
                        <input type="number" placeholder="توان" value={formData.specs?.power || ''} onChange={e => setFormData({...formData, specs: {...formData.specs, power: parseInt(e.target.value)}})} />
                        <input type="number" placeholder="ولتاژ" value={formData.specs?.voltage || ''} onChange={e => setFormData({...formData, specs: {...formData.specs, voltage: parseInt(e.target.value)}})} />
                      </div>
                    </div>

                    {/* تصاویر (map با کلیدهای 0,1,2) */}
                    <h4>تصاویر محصول</h4>
                    {[0,1,2].map(idx => (
                      <div key={idx} className="form-group">
                        <label>تصویر {idx+1}</label>
                        <input type="file" accept="image/*" onChange={e => handleImageUpload(e, `images.${idx}.url`)} />
                        {imagePreview[`images.${idx}.url`] && <img src={imagePreview[`images.${idx}.url`]} style={{maxWidth:'80px'}} />}
                        <input type="text" placeholder="توضیح" value={formData.images?.[idx]?.caption || ''} onChange={e => {
                          const newImgs = {...formData.images};
                          if (!newImgs[idx]) newImgs[idx] = {};
                          newImgs[idx].caption = e.target.value;
                          setFormData({...formData, images: newImgs});
                        }} />
                      </div>
                    ))}
                    
                    <div className="form-row">
                      <div className="form-group checkbox"><label><input type="checkbox" checked={formData.isFeatured || false} onChange={e => setFormData({...formData, isFeatured: e.target.checked})} /> ویژه</label></div>
                      <div className="form-group checkbox"><label><input type="checkbox" checked={formData.isAvailable || false} onChange={e => setFormData({...formData, isAvailable: e.target.checked})} /> موجود</label></div>
                    </div>
                    <div className="form-group"><label>کلمات کلیدی (با کاما)</label><input type="text" value={formData.keywords ? formData.keywords.join(', ') : ''} onChange={e => setFormData({...formData, keywords: e.target.value.split(',').map(k => k.trim())})} /></div>
                  </>
                )}

                {/* ===== پروژه‌ها ===== */}
                {selectedCollection === 'projects' && (
                  <>
                    <div className="form-group"><label>نام پروژه *</label><input type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} required /></div>
                    <div className="form-row">
                      <div className="form-group"><label>موقعیت</label><input type="text" value={formData.location || ''} onChange={e => setFormData({...formData, location: e.target.value})} /></div>
                      <div className="form-group"><label>توان</label><input type="text" value={formData.power || ''} onChange={e => setFormData({...formData, power: e.target.value})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>تاریخ شروع</label><input type="date" value={formatDateForInput(formData.startDate)} onChange={e => setFormData({...formData, startDate: e.target.value})} /></div>
                      <div className="form-group"><label>تاریخ پایان</label><input type="date" value={formatDateForInput(formData.endDate)} onChange={e => setFormData({...formData, endDate: e.target.value})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>وضعیت</label>
                        <select value={formData.status || 'ongoing'} onChange={e => setFormData({...formData, status: e.target.value})}>
                          <option value="ongoing">در حال اجرا</option><option value="completed">تکمیل</option><option value="planned">برنامه‌ریزی</option>
                        </select>
                      </div>
                      <div className="form-group"><label>هزینه کل</label><input type="number" value={formData.totalCost || ''} onChange={e => setFormData({...formData, totalCost: parseInt(e.target.value)})} /></div>
                    </div>
                    <div className="form-group"><label>توضیحات</label><textarea value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} rows="3" /></div>
                    
                    {/* تصاویر image1, image2, image3 */}
                    <h4>تصاویر پروژه</h4>
                    {[1,2,3].map(num => (
                      <div key={num} className="form-group">
                        <label>تصویر {num}</label>
                        <input type="file" accept="image/*" onChange={e => handleImageUpload(e, `image${num}.image${num}_url`)} />
                        {imagePreview[`image${num}.image${num}_url`] && <img src={imagePreview[`image${num}.image${num}_url`]} style={{maxWidth:'80px'}} />}
                        <input type="text" placeholder="توضیح" value={formData[`image${num}`]?.[`image${num}_caption`]|| ''} onChange={e => {
                          const imgField = `image${num}`;
                          setFormData({...formData, [imgField]: {...formData[imgField], [`image${num}_caption`]: e.target.value}});
                        }} />
                      </div>
                    ))}
                    
                    {/* مهندسین */}
                    <h4>مهندسین پروژه</h4>
                    {[0,1].map(idx => (
                      <div key={idx} className="form-row">
                        <input type="text" placeholder="نام مهندس" value={formData.engineers?.[idx]?.name || ''} onChange={e => {
                          const newEng = [...(formData.engineers || [])];
                          if (!newEng[idx]) newEng[idx] = {};
                          newEng[idx].name = e.target.value;
                          setFormData({...formData, engineers: newEng});
                        }} />
                        <input type="text" placeholder="نقش" value={formData.engineers?.[idx]?.role || ''} onChange={e => {
                          const newEng = [...(formData.engineers || [])];
                          if (!newEng[idx]) newEng[idx] = {};
                          newEng[idx].role = e.target.value;
                          setFormData({...formData, engineers: newEng});
                        }} />
                      </div>
                    ))}
                  </>
                )}

                {/* ===== خدمات ===== */}
                {selectedCollection === 'services' && (
                  <>
                    <div className="form-group"><label>عنوان خدمت *</label><input type="text" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} required /></div>
                    <div className="form-row">
                      <div className="form-group"><label>آیکون</label><input type="text" value={formData.icon || ''} onChange={e => setFormData({...formData, icon: e.target.value})} /></div>
                      <div className="form-group"><label>ترتیب</label><input type="number" value={formData.order || ''} onChange={e => setFormData({...formData, order: parseInt(e.target.value)})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>قیمت</label><input type="number" value={formData.price || ''} onChange={e => setFormData({...formData, price: parseInt(e.target.value)})} /></div>
                      <div className="form-group"><label>مدت زمان</label><input type="text" value={formData.duration || ''} onChange={e => setFormData({...formData, duration: e.target.value})} /></div>
                    </div>
                    <div className="form-group"><label>توضیحات</label><textarea value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} rows="3" /></div>
                    <div className="form-group"><label>ویژگی‌ها (هر خط)</label><textarea value={formData.features ? formData.features.join('\n') : ''} onChange={e => setFormData({...formData, features: e.target.value.split('\n').filter(f => f.trim())})} rows="4" /></div>
                  </>
                )}

                {/* ===== سیستم‌ها ===== */}
                {selectedCollection === 'systems' && (
                  <>
                    <div className="form-group"><label>نام سیستم *</label><input type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} required /></div>
                    <div className="form-row">
                      <div className="form-group"><label>نوع</label>
                        <select value={formData.type || 'solar'} onChange={e => setFormData({...formData, type: e.target.value})}>
                          <option value="solar">سولر</option><option value="water">واتر پمپ</option><option value="hybrid">ترکیبی</option>
                        </select>
                      </div>
                      <div className="form-group"><label>توان</label><input type="text" value={formData.power || ''} onChange={e => setFormData({...formData, power: e.target.value})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>قیمت</label><input type="number" value={formData.price || ''} onChange={e => setFormData({...formData, price: parseInt(e.target.value)})} /></div>
                      <div className="form-group"><label>قیمت با تخفیف</label><input type="number" value={formData.priceWithDiscount || ''} onChange={e => setFormData({...formData, priceWithDiscount: parseInt(e.target.value)})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>ولتاژ</label><input type="text" value={formData.voltage || ''} onChange={e => setFormData({...formData, voltage: e.target.value})} /></div>
                      <div className="form-group"><label>فرکانس</label><input type="text" value={formData.frequency || ''} onChange={e => setFormData({...formData, frequency: e.target.value})} /></div>
                    </div>
                    <div className="form-group"><label>توضیحات</label><textarea value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} rows="3" /></div>
                    
                    {/* مشخصات فنی */}
                    <h4>مشخصات فنی</h4>
                    <div className="form-row">
                      <div className="form-group"><label>تعداد پنل</label><input type="number" value={formData.specs?.panelCount || ''} onChange={e => setFormData({...formData, specs: {...formData.specs, panelCount: parseInt(e.target.value)}})} /></div>
                      <div className="form-group"><label>توان پنل</label><input type="number" value={formData.specs?.panelPower || ''} onChange={e => setFormData({...formData, specs: {...formData.specs, panelPower: parseInt(e.target.value)}})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>تعداد باتری</label><input type="number" value={formData.specs?.batteryCount || ''} onChange={e => setFormData({...formData, specs: {...formData.specs, batteryCount: parseInt(e.target.value)}})} /></div>
                      <div className="form-group"><label>ظرفیت باتری</label><input type="number" value={formData.specs?.batteryCapacity || ''} onChange={e => setFormData({...formData, specs: {...formData.specs, batteryCapacity: parseInt(e.target.value)}})} /></div>
                    </div>
                    
                    {/* تصاویر */}
                    <h4>تصاویر سیستم</h4>
                    {[0,1].map(idx => (
                      <div key={idx} className="form-group">
                        <label>تصویر {idx+1}</label>
                        <input type="file" accept="image/*" onChange={e => handleImageUpload(e, `images.${idx}.url`)} />
                        {imagePreview[`images.${idx}.url`] && <img src={imagePreview[`images.${idx}.url`]} style={{maxWidth:'80px'}} />}
                      </div>
                    ))}
                  </>
                )}

                {/* ===== سوالات متداول ===== */}
                {selectedCollection === 'faq' && (
                  <>
                    <div className="form-group"><label>پرسش *</label><input type="text" value={formData.question || ''} onChange={e => setFormData({...formData, question: e.target.value})} required /></div>
                    <div className="form-group"><label>پاسخ *</label><textarea value={formData.answer || ''} onChange={e => setFormData({...formData, answer: e.target.value})} rows="5" required /></div>
                    <div className="form-row">
                      <div className="form-group"><label>دسته‌بندی</label><input type="text" value={formData.category || ''} onChange={e => setFormData({...formData, category: e.target.value})} /></div>
                      <div className="form-group"><label>ترتیب</label><input type="number" value={formData.order || ''} onChange={e => setFormData({...formData, order: parseInt(e.target.value)})} /></div>
                    </div>
                    <div className="form-group checkbox"><label><input type="checkbox" checked={formData.isActive || false} onChange={e => setFormData({...formData, isActive: e.target.checked})} /> فعال</label></div>
                  </>
                )}

                {/* ===== درباره ما (بدون برنامه‌نویس) ===== */}
                {selectedCollection === 'about_us' && (
                  <>
                    <div className="form-group"><label>نام شرکت</label><input type="text" value={formData.companyName || ''} onChange={e => setFormData({...formData, companyName: e.target.value})} /></div>
                    <div className="form-group"><label>نام کامل</label><input type="text" value={formData.fullName || ''} onChange={e => setFormData({...formData, fullName: e.target.value})} /></div>
                    <div className="form-group"><label>توضیحات</label><textarea value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} rows="4" /></div>
                    <div className="form-row">
                      <div className="form-group"><label>سال تأسیس</label><input type="text" value={formData.established || ''} onChange={e => setFormData({...formData, established: e.target.value})} /></div>
                      <div className="form-group"><label>مکان</label><input type="text" value={formData.location || ''} onChange={e => setFormData({...formData, location: e.target.value})} /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>ماموریت</label><input type="text" value={formData.mission || ''} onChange={e => setFormData({...formData, mission: e.target.value})} /></div>
                      <div className="form-group"><label>چشم‌انداز</label><input type="text" value={formData.vision || ''} onChange={e => setFormData({...formData, vision: e.target.value})} /></div>
                    </div>
                    <h4>آمار</h4>
                    <div className="form-row">
                      <div className="form-group"><label>پروژه‌ها</label><input type="text" value={formData.stats?.projects || ''} onChange={e => setFormData({...formData, stats: {...formData.stats, projects: e.target.value}})} /></div>
                      <div className="form-group"><label>مشتریان</label><input type="text" value={formData.stats?.customers || ''} onChange={e => setFormData({...formData, stats: {...formData.stats, customers: e.target.value}})} /></div>
                    </div>
                  </>
                )}

                {/* ===== ارتباط با ما ===== */}
                {selectedCollection === 'contact_info' && (
                  <>
                    <div className="form-group"><label>ایمیل</label><input type="email" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
                    <div className="form-group"><label>آدرس</label><input type="text" value={formData.location || ''} onChange={e => setFormData({...formData, location: e.target.value})} /></div>
                    <div className="form-group"><label>تلفن‌ها (با کاما)</label><input type="text" value={formData.phones ? formData.phones.join(', ') : ''} onChange={e => setFormData({...formData, phones: e.target.value.split(',').map(p => p.trim())})} /></div>
                    <div className="form-group"><label>ساعات کاری</label><input type="text" value={formData.workingHours || ''} onChange={e => setFormData({...formData, workingHours: e.target.value})} /></div>
                    <h4>شبکه‌های اجتماعی</h4>
                    <div className="form-group"><label>فیسبوک</label><input type="text" value={formData.social?.facebook || ''} onChange={e => setFormData({...formData, social: {...formData.social, facebook: e.target.value}})} /></div>
                    <div className="form-group"><label>یوتیوب</label><input type="text" value={formData.social?.youtube || ''} onChange={e => setFormData({...formData, social: {...formData.social, youtube: e.target.value}})} /></div>
                    <h4>واتساپ</h4>
                    <div className="form-group"><label>واتساپ ۱</label><input type="text" value={formData.whatsapp?.['1'] || ''} onChange={e => setFormData({...formData, whatsapp: {...formData.whatsapp, '1': e.target.value}})} /></div>
                    <div className="form-group"><label>واتساپ ۲</label><input type="text" value={formData.whatsapp?.['2'] || ''} onChange={e => setFormData({...formData, whatsapp: {...formData.whatsapp, '2': e.target.value}})} /></div>
                  </>
                )}

                {/* ===== اسلایدر اصلی ===== */}
                {selectedCollection === 'home_slider' && (
                  <>
                    <div className="form-row">
                      <div className="form-group checkbox"><label><input type="checkbox" checked={formData.autoPlay || false} onChange={e => setFormData({...formData, autoPlay: e.target.checked})} /> پخش خودکار</label></div>
                      <div className="form-group"><label>فاصله (ms)</label><input type="number" value={formData.interval || 5000} onChange={e => setFormData({...formData, interval: parseInt(e.target.value)})} /></div>
                    </div>
                    {[1,2,3,4].map(num => (
                      <div key={num} className="form-group">
                        <h4>اسلاید {num}</h4>
                        <input type="text" placeholder="عنوان" value={formData[`slide${num}`]?.title || ''} onChange={e => setFormData({...formData, [`slide${num}`]: {...formData[`slide${num}`], title: e.target.value}})} />
                        <input type="text" placeholder="زیرعنوان" value={formData[`slide${num}`]?.subtitle || ''} onChange={e => setFormData({...formData, [`slide${num}`]: {...formData[`slide${num}`], subtitle: e.target.value}})} />
                        <div className="form-group">
                          <label>تصویر</label>
                          <input type="file" accept="image/*" onChange={e => handleImageUpload(e, `slide${num}.image`)} />
                          {imagePreview[`slide${num}.image`] && <img src={imagePreview[`slide${num}.image`]} style={{maxWidth:'80px'}} />}
                        </div>
                        <div className="form-row">
                          <input type="text" placeholder="متن دکمه" value={formData[`slide${num}`]?.buttonText || ''} onChange={e => setFormData({...formData, [`slide${num}`]: {...formData[`slide${num}`], buttonText: e.target.value}})} />
                          <input type="text" placeholder="لینک دکمه" value={formData[`slide${num}`]?.buttonLink || ''} onChange={e => setFormData({...formData, [`slide${num}`]: {...formData[`slide${num}`], buttonLink: e.target.value}})} />
                        </div>
                      </div>
                    ))}
                  </>
                )}

                {/* ===== ادمین‌ها ===== */}
                {selectedCollection === 'admins' && (
                  <>
                    <div className="form-row">
                      <div className="form-group"><label>نام *</label><input type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} required /></div>
                      <div className="form-group"><label>ایمیل *</label><input type="email" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} required /></div>
                    </div>
                    <div className="form-row">
                      <div className="form-group"><label>نقش</label>
                        <select value={formData.role || 'admin'} onChange={e => setFormData({...formData, role: e.target.value})}>
                          <option value="admin">ادمین معمولی</option><option value="super">ادمین ارشد</option>
                        </select>
                      </div>
                      <div className="form-group"><label>دسترسی‌ها (با کاما)</label><input type="text" value={formData.permissions ? formData.permissions.join(', ') : ''} onChange={e => setFormData({...formData, permissions: e.target.value.split(',').map(p => p.trim())})} /></div>
                    </div>
                    {!editingItem && <div className="form-group"><label>رمز عبور *</label><input type="password" value={formData.password || ''} onChange={e => setFormData({...formData, password: e.target.value})} required /></div>}
                  </>
                )}

                <div className="form-actions">
                  <button type="submit" className="submit-btn"><i className="fas fa-save"></i> ذخیره</button>
                  <button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>انصراف</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;