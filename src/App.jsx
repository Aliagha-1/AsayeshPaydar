import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import './styles/main.css';
import './styles/responsive.css';

// ایمپورت صفحات
import Home from './pages/Home';
import Products from './pages/Products';
import Services from './pages/Services';
import Projects from './pages/Projects';
import Systems from './pages/Systems';
import SystemBuilder from './pages/SystemBuilder';
import Contact from './pages/Contact';
import About from './pages/About';
import Admin from './pages/Admin';
import ChatBot from './components/ChatBot';

function AppContent() {
  const [darkMode, setDarkMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  // منوی اصلی (بدون گزینه ادمین)
  const menu = [
    { id: 'home', name: 'صفحه اصلی' },
    { id: 'products', name: 'محصولات' },
    { id: 'services', name: 'خدمات' },
    { id: 'projects', name: 'کارهای ما' },
    { id: 'systems', name: 'سیستم‌ها' },
    { id: 'builder', name: 'سازنده سیستم' },
    { id: 'contact', name: 'ارتباط با ما' },
    { id: 'about', name: 'درباره ما' }
  ];

  const handleNavigation = (page) => {
    setMenuOpen(false);
    navigate(page === 'home' ? '/' : `/${page}`);
  };

  // چک کردن صفحه ادمین (از طریق مسیر)
  const isAdminPage = window.location.pathname === '/admin';

  return (
    <div className={darkMode ? 'dark-mode' : ''}>
      {/* هدر ساده - فقط در صفحات غیر ادمین */}
      {!isAdminPage && (
        <header className="simple-header">
          <div className="header-container">
            <button 
              className="hamburger"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="منو"
            >
              <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
              <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
              <span className={`hamburger-line ${menuOpen ? 'open' : ''}`}></span>
            </button>

            <div className="logo" onClick={() => handleNavigation('home')}>
              <span className="logo-icon">☀️</span>
              <h1>آسایش پایدار</h1>
            </div>

            <button 
              className="theme-toggle"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="تغییر تم"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
          </div>

          {/* منوی دسکتاپ */}
          <nav className="desktop-nav">
            {menu.map(item => (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id)}
              >
                {item.name}
              </button>
            ))}
          </nav>

          {/* منوی موبایل (همبرگری) */}
          <nav className={`mobile-nav ${menuOpen ? 'open' : ''}`}>
            {menu.map(item => (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id)}
              >
                {item.name}
              </button>
            ))}
          </nav>
        </header>
      )}

      {/* محتوای اصلی */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/product/:id" element={<Products />} />
          <Route path="/services" element={<Services />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/project/:id" element={<Projects />} />
          <Route path="/systems" element={<Systems />} />
          <Route path="/system/:id" element={<Systems />} />
          <Route path="/builder" element={<SystemBuilder />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          {/* مسیر مخفی ادمین */}
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>

      {/* فوتر ساده - فقط در صفحات غیر ادمین */}
      {!isAdminPage && (
        <footer className="simple-footer">
          <p>© {new Date().getFullYear()} آسایش پایدار | تمامی حقوق محفوظ است</p>
        </footer>
      )}

      {/* چت بات (فقط در صفحات غیر ادمین) */}
      {!isAdminPage && <ChatBot />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;