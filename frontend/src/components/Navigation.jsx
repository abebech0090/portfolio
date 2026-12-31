import { useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';

const links = ['home', 'about', 'education', 'skills', 'projects', 'contact'];

export default function Navigation({ t, name, language, setLanguage, theme, toggleTheme }) {
  const [menuOpen, setMenuOpen] = useState(false);

  function navigateTo(id) {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <header className="site-header">
      <nav className="navigation container" aria-label={t.nav.ariaLabel}>
        <button className="brand" onClick={() => navigateTo('home')} aria-label="Abebech Tiruye, home">
          <span className="brand-mark">A<span>.</span></span>
          <span>{name}<span className="brand-dot">.</span></span>
        </button>
        <div className={`nav-links${menuOpen ? ' nav-links--open' : ''}`}>
          {links.map((key) => (
            <button key={key} className={`nav-link${key === 'contact' ? ' nav-link--contact' : ''}`} onClick={() => navigateTo(key)}>
              {t.nav[key]}
              {key === 'contact' && <ArrowUpRight size={14} aria-hidden="true" />}
            </button>
          ))}
          <div className="nav-tools">
            <button className="icon-button language-button" onClick={() => setLanguage(language === 'en' ? 'am' : 'en')} aria-label={`${t.language.switch}: ${language === 'en' ? t.language.am : t.language.en}`}>
              {language === 'en' ? 'አማ' : 'EN'}
            </button>
            <button className="icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? t.theme.light : t.theme.dark}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
        <div className="nav-tools nav-tools--desktop">
          <button className="icon-button language-button" onClick={() => setLanguage(language === 'en' ? 'am' : 'en')} aria-label={`${t.language.switch}: ${language === 'en' ? t.language.am : t.language.en}`}>
            {language === 'en' ? 'አማ' : 'EN'}
          </button>
          <button className="icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? t.theme.light : t.theme.dark}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu} aria-expanded={menuOpen}>
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </nav>
    </header>
  );
}
