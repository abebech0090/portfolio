import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Atom, Braces, Code2, Database, FileCode2, GitBranch, GraduationCap, MapPin, Palette, PanelsTopLeft, Server, Smartphone, Sparkles, Waypoints } from 'lucide-react';
import Navigation from './components/Navigation.jsx';
import HeroSection from './components/HeroSection.jsx';
import SectionHeading from './components/SectionHeading.jsx';
import ProjectCard from './components/ProjectCard.jsx';
import ProjectDialog from './components/ProjectDialog.jsx';
import ContactForm from './components/ContactForm.jsx';
import Footer from './components/Footer.jsx';
import translations from './translations/index.js';
import { getProjects, getPublicCertificates, getPublicProfile, getAssetUrl, trackEvent } from './services/api.js';
import { formatAddisDateOnly } from './utils/dateTime.js';
import AdminDashboard from './pages/AdminDashboard.jsx';

const skillIcons = [FileCode2, Palette, Braces, Atom, Code2, Server, Database, Waypoints, GitBranch, PanelsTopLeft, Smartphone];

function readStorage(key, fallback) {
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  if (window.location.pathname.replace(/\/+$/, '') === '/admin') {
    return <AdminDashboard />;
  }
  return <Portfolio />;
}

function Portfolio() {
  const [language, setLanguage] = useState(() => readStorage('portfolio-language', 'en'));
  const [theme, setTheme] = useState(() => readStorage('portfolio-theme', 'dark'));
  const [projects, setProjects] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [profile, setProfile] = useState(null);
  const [projectsStatus, setProjectsStatus] = useState('loading');
  const [selectedProject, setSelectedProject] = useState(null);
  const t = useMemo(() => translations[language] || translations.en, [language]);
  const closeProjectDialog = useCallback(() => setSelectedProject(null), []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
    document.title = t.metaTitle;
    try {
      window.localStorage.setItem('portfolio-language', language);
      window.localStorage.setItem('portfolio-theme', theme);
    } catch {
      // Preferences remain usable for this session when storage is disabled.
    }
  }, [language, theme, t.metaTitle]);

  useEffect(() => {
    let active = true;
    getProjects()
      .then((projectData) => {
        if (!active) return;
        setProjects(projectData);
        setProjectsStatus('loaded');
      })
      .catch(() => {
        if (active) setProjectsStatus('error');
      });
    getPublicProfile()
      .then((profileData) => {
        if (active) setProfile(profileData);
      })
      .catch(() => {
        if (active) setProfile(null);
      });
    getPublicCertificates()
      .then((certificateData) => {
        if (active) setCertificates(certificateData);
      })
      .catch(() => {
        if (active) setCertificates([]);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    void trackEvent('page_view');
    const handleContactClick = (event) => {
      const link = event.target.closest('a[href^="#contact"], a[href^="mailto:"], a[href^="tel:"]');
      if (link) void trackEvent('contact_click');
    };
    document.addEventListener('click', handleContactClick);
    return () => document.removeEventListener('click', handleContactClick);
  }, []);

  const toggleTheme = useCallback(() => setTheme((value) => value === 'dark' ? 'light' : 'dark'), []);
  const activeT = useMemo(() => ({
    ...t,
    hero: {
      ...t.hero,
      title: profile?.name || t.hero.title,
      role: profile?.title || t.hero.role,
    },
    about: {
      ...t.about,
      intro: profile?.aboutIntro?.[language] || t.about.intro,
      body: profile?.aboutBody?.[language] || t.about.body,
      interests: profile?.interests?.[language] || t.about.interests,
      location: profile?.location?.[language] || t.about.location,
    },
    education: {
      ...t.education,
      university: profile?.university?.[language] || t.education.university,
      degree: profile?.degree?.[language] || t.education.degree,
    },
    skills: {
      ...t.skills,
      items: profile?.skills?.[language] || t.skills.items,
    },
    contact: {
      ...t.contact,
      emailAddress: profile?.email || t.contact.emailAddress,
      phone: profile?.phone || t.contact.phone,
      location: profile?.location?.[language] || t.contact.location,
    },
    footer: {
      ...t.footer,
      role: profile?.title || t.footer.role,
    },
  }), [t, profile, language]);
  const skills = [
    ...activeT.skills.items.map((skill, index) => ({
      icon: skillIcons[index % skillIcons.length],
      item: skill,
      category: activeT.skills.categories[index % activeT.skills.categories.length],
    })),
  ];

  return (
    <>
      <Navigation t={activeT} name={activeT.hero.title} language={language} setLanguage={setLanguage} theme={theme} toggleTheme={toggleTheme} />
      <main>
        <HeroSection t={activeT} photoUrl={profile?.photoUrl} cvUrl={profile?.cvUrl} />
        <section className="about-section section-wrap" id="about">
          <div className="container about-layout">
            <div className="about-main">
              <SectionHeading eyebrow={activeT.about.eyebrow} title={<>{activeT.about.title}<br /><span className="text-gradient">{activeT.about.titleAccent}</span></>} />
              <p className="about-intro">{activeT.about.intro}</p>
              <p className="about-body">{activeT.about.body}</p>
              <div className="about-location"><MapPin size={16} /><span>{activeT.about.location}</span><span className="location-divider" /> <span>{activeT.education.university}</span></div>
            </div>
            <div className="interests-card">
              <div className="interests-card-top"><span className="interests-icon"><Sparkles size={18} /></span><span className="interests-index">01 / {String(activeT.about.interests.length).padStart(2, '0')}</span></div>
              <h3>{activeT.about.interestsTitle}</h3>
              <div className="interest-list">{activeT.about.interests.map((interest, index) => <span key={`${interest}-${index}`}><i>{String(index + 1).padStart(2, '0')}</i>{interest}</span>)}</div>
            </div>
          </div>
        </section>
        <section className="education-section section-wrap" id="education">
          <div className="container">
            <SectionHeading eyebrow={activeT.education.eyebrow} title={activeT.education.title} centered />
            <div className="education-timeline">
              <div className="timeline-line" />
              <div className="timeline-marker"><GraduationCap size={20} /></div>
              <article className="education-card">
                <div className="education-card-top"><span className="education-icon"><GraduationCap size={22} /></span><span className="education-period">{activeT.education.completed}</span></div>
                <h3>{activeT.education.degree}</h3>
                <p className="education-university">{activeT.education.university}</p>
                <div className="education-bottom"><span><MapPin size={14} />{activeT.contact.location}</span><span className="gpa-badge">{activeT.education.gpa}<b>{profile?.gpa || '3.49'}</b></span></div>
              </article>
            </div>
          </div>
        </section>
        <section className="skills-section section-wrap" id="skills">
          <div className="container">
            <SectionHeading eyebrow={activeT.skills.eyebrow} title={activeT.skills.title} description={activeT.skills.description} />
            <div className="skills-grid">
              {skills.map(({ icon: Icon, category, item }, index) => <article className="skill-card" key={`${category}-${index}`}><span className={`skill-icon skill-icon--${index % 4}`}><Icon size={20} /></span><span className="skill-category">{category}</span><h3>{item}</h3><span className="skill-card-number">{String(index + 1).padStart(2, '0')}</span></article>)}
            </div>
          </div>
        </section>
        {certificates.length > 0 && <section className="certificates-section section-wrap">
          <div className="container">
            <SectionHeading eyebrow={activeT.certificates.eyebrow} title={activeT.certificates.title} description={activeT.certificates.description} />
            <div className="certificates-grid">{certificates.map((certificate) => {
              const title = language === 'am' ? certificate.titleAm : certificate.title;
              const issuer = language === 'am' ? certificate.issuerAm : certificate.issuer;
              const description = language === 'am' ? certificate.descriptionAm : certificate.description;
              const assetUrl = `/api/assets/certificate-${certificate.id}-asset`;
              return <article className="certificate-card" key={certificate.id}>
                {certificate.assetAvailable && certificate.assetContentType?.startsWith('image/')
                  ? <img className="certificate-image" src={getAssetUrl(assetUrl)} alt={title} loading="lazy" />
                  : <div className="certificate-icon"><GraduationCap size={24} /></div>}
                <p className="certificate-issuer">{activeT.certificates.issuer} · {issuer}</p>
                <h3>{title}</h3>
                {description && <p className="certificate-description">{description}</p>}
                {certificate.issuedOn && <p className="certificate-date">{activeT.certificates.issued} · {formatAddisDateOnly(certificate.issuedOn, language === 'am' ? 'am-ET' : 'en', { year: 'numeric', month: 'long' })}</p>}
                {certificate.credentialUrl && <a className="certificate-link" href={certificate.credentialUrl} target="_blank" rel="noreferrer">{activeT.certificates.viewCredential}<ArrowUpRight size={14} /></a>}
                {!certificate.credentialUrl && certificate.assetAvailable && certificate.assetContentType === 'application/pdf' && <a className="certificate-link" href={getAssetUrl(assetUrl)} target="_blank" rel="noreferrer">{activeT.certificates.viewCredential}<ArrowUpRight size={14} /></a>}
              </article>;
            })}</div>
          </div>
        </section>}
        <section className="projects-section section-wrap" id="projects">
          <div className="container">
            <div className="projects-heading-row"><SectionHeading eyebrow={activeT.projects.eyebrow} title={activeT.projects.title} description={activeT.projects.description} /></div>
            {projectsStatus === 'loading' && <p className="projects-message" role="status">{activeT.projects.loading}</p>}
            {projectsStatus === 'error' && <p className="projects-message projects-message--error" role="alert">{activeT.projects.loadError}</p>}
            {projectsStatus === 'loaded' && projects.length === 0 && <p className="projects-message">{activeT.projects.empty}</p>}
            {projectsStatus === 'loaded' && projects.length > 0 && <div className="projects-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} t={activeT} language={language} onDetails={setSelectedProject} />)}</div>}
            <a className="projects-contact-link" href="#contact">{activeT.hero.contact}<ArrowUpRight size={16} /></a>
          </div>
        </section>
        <section className="contact-section section-wrap" id="contact">
          <div className="container">
            <div className="contact-heading">
              <div><SectionHeading eyebrow={activeT.contact.eyebrow} title={activeT.contact.title} description={activeT.contact.description} /></div>
              <div className="contact-orb"><span>✳</span></div>
            </div>
            <div className="contact-layout">
              <div className="contact-info">
                <h3>{activeT.contact.infoTitle}</h3>
                <a className="contact-info-row" href={`mailto:${activeT.contact.emailAddress}`}><span className="contact-info-icon"><span>@</span></span><span><small>{activeT.contact.emailLabel}</small><b>{activeT.contact.emailAddress}</b></span><ArrowUpRight size={16} /></a>
                <a className="contact-info-row" href={`tel:${activeT.contact.phone}`}><span className="contact-info-icon"><span>↗</span></span><span><small>{activeT.contact.phoneLabel}</small><b>{activeT.contact.phone}</b></span><ArrowUpRight size={16} /></a>
                <div className="contact-info-row"><span className="contact-info-icon"><MapPin size={17} /></span><span><small>{activeT.contact.locationLabel}</small><b>{activeT.contact.location}</b></span></div>
                <div className="contact-note"><span className="availability-dot" />{activeT.hero.availability}</div>
              </div>
              <ContactForm t={activeT} />
            </div>
          </div>
        </section>
      </main>
      <Footer t={activeT} name={activeT.hero.title} />
      <ProjectDialog project={selectedProject} t={activeT} language={language} onClose={closeProjectDialog} />
    </>
  );
}
