import { ArrowUp, ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { formatAddisDate } from '../utils/dateTime.js';

const navKeys = ['home', 'about', 'education', 'skills', 'projects', 'contact'];

export default function Footer({ t, name }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <a className="brand footer-logo" href="#home"><span className="brand-mark">{name.trim().charAt(0)}<span>.</span></span><span>{name}<span className="brand-dot">.</span></span></a>
            <p>{t.footer.role}</p>
            <span className="footer-note">{t.footer.note} <span>✳</span></span>
          </div>
          <div className="footer-links">
            <h3>{t.footer.quickLinks}</h3>
            <div className="footer-link-grid">{navKeys.map((key) => <a href={`#${key}`} key={key}>{t.nav[key]}</a>)}</div>
          </div>
          <div className="footer-contact">
            <h3>{t.footer.contact}</h3>
            <a href={`mailto:${t.contact.emailAddress}`}><Mail size={15} />{t.contact.emailLabel}: {t.contact.emailAddress}</a>
            <a href={`tel:${t.contact.phone}`}><Phone size={15} />{t.contact.phone}</a>
            <span><MapPin size={15} />{t.contact.location}</span>
          </div>
          <a className="back-top" href="#home" aria-label={t.footer.backToTop}><ArrowUp size={19} /><span>{t.footer.backToTop}</span></a>
        </div>
        <div className="footer-bottom">
          <p>© {formatAddisDate(new Date(), 'en-US', { year: 'numeric' })} {name}. {t.footer.rights}</p>
          <a href="#home">{t.footer.backToTop}<ArrowUpRight size={14} /></a>
        </div>
      </div>
    </footer>
  );
}
