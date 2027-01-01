import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine, ArrowLeft, BarChart3, Check, ChevronRight, CircleUserRound,
  FileImage, FolderKanban, LayoutDashboard, LoaderCircle, LogOut,
  Languages, Mail, Moon, Plus, Save, ShieldCheck, Sun, Trash2, Upload, Users, X,
} from 'lucide-react';
import { adminApi, getAssetUrl } from '../services/api.js';
import adminTranslations from '../translations/admin.js';
import { formatAddisDate, getRecentAddisCalendarDays } from '../utils/dateTime.js';
import './admin.css';

const languageStorageKey = 'portfolio-admin-language';
const themeStorageKey = 'portfolio-admin-theme';

function translate(language, phrase, replacements = {}) {
  const text = adminTranslations[language]?.[phrase] || phrase;
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in replacements ? replacements[key] : match));
}

function getAuthErrorMessage(error) {
  if (error.message === 'CORS_ORIGIN_DENIED' || error.message === 'CSRF_ORIGIN_DENIED') {
    return 'This site is not allowed to sign in. Check CORS_ORIGIN in the Render environment.';
  }
  if (error.message === 'ADMIN_NOT_CONFIGURED') {
    return 'Admin login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH in the backend environment.';
  }
  if (error.message === 'SERVICE_UNAVAILABLE' || error.status === 503) {
    return 'The authentication service is unavailable. Check Render logs and the database session table.';
  }
  if (error.status === 429) {
    return 'Too many sign-in attempts. Try again in 15 minutes.';
  }
  if (error.status === 401) {
    return 'Email or password is incorrect.';
  }
  if (error.message === 'network') {
    return 'Could not reach the API. Check the Vercel API proxy and Render service.';
  }
  return 'Unable to sign in. Check that the API and database are available.';
}

function readAdminLanguage() {
  try {
    return window.localStorage.getItem(languageStorageKey) === 'am' ? 'am' : 'en';
  } catch {
    return 'en';
  }
}

function readAdminTheme() {
  try {
    return window.localStorage.getItem(themeStorageKey) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'certificates', label: 'Certificates', icon: FileImage },
  { id: 'profile', label: 'Portfolio content', icon: CircleUserRound },
  { id: 'messages', label: 'Messages', icon: Mail },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

const blankProject = {
  id: '',
  title: '',
  titleAm: '',
  description: '',
  descriptionAm: '',
  projectType: '',
  projectTypeAm: '',
  technologies: '',
  githubUrl: '',
  liveUrl: '',
  theme: 'violet',
  displayOrder: '0',
  published: true,
};

function toProjectDraft(project) {
  return {
    id: project.id,
    title: project.title,
    titleAm: project.titleAm || '',
    description: project.description,
    descriptionAm: project.descriptionAm || '',
    projectType: project.projectType,
    projectTypeAm: project.projectTypeAm || '',
    technologies: project.technologies.join(', '),
    githubUrl: project.githubUrl || '',
    liveUrl: project.liveUrl || '',
    theme: project.theme,
    displayOrder: String(project.displayOrder),
    published: project.published,
  };
}

function toProfileDraft(profile) {
  const content = { ...profile };
  delete content.photoUrl;
  delete content.cvUrl;
  return {
    ...content,
    skills: {
      en: profile.skills.en.join('\n'),
      am: profile.skills.am.join('\n'),
    },
    interests: {
      en: profile.interests.en.join('\n'),
      am: profile.interests.am.join('\n'),
    },
  };
}

function toProfilePayload(draft) {
  return {
    ...draft,
    skills: {
      en: draft.skills.en.split('\n').map((item) => item.trim()).filter(Boolean),
      am: draft.skills.am.split('\n').map((item) => item.trim()).filter(Boolean),
    },
    interests: {
      en: draft.interests.en.split('\n').map((item) => item.trim()).filter(Boolean),
      am: draft.interests.am.split('\n').map((item) => item.trim()).filter(Boolean),
    },
  };
}

function ErrorNotice({ children, language }) {
  return children ? <p className="admin-notice admin-notice--error" role="alert">{language ? translate(language, children) : children}</p> : null;
}

function LanguageSwitcher({ language, setLanguage }) {
  const nextLanguage = language === 'en' ? 'am' : 'en';
  return (
    <button
      className="admin-language-switcher"
      type="button"
      aria-label={translate(language, 'Switch dashboard language')}
      aria-pressed={language === 'am'}
      onClick={() => setLanguage(nextLanguage)}
    >
      <Languages size={14} />
      {translate(language, 'English / አማርኛ')}
    </button>
  );
}

function ThemeSwitcher({ language, theme, setTheme }) {
  const isDark = theme === 'dark';
  const label = translate(language, isDark ? 'Switch to light mode' : 'Switch to dark mode');
  const Icon = isDark ? Moon : Sun;

  return (
    <button
      className="admin-theme-toggle"
      type="button"
      aria-label={label}
      aria-pressed={!isDark}
      title={label}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}

function FileUpload({ label, accept, onUpload, currentUrl, onDelete, help, language }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submitFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      await onUpload(file);
    } catch (uploadError) {
      setError(uploadError.message === 'INVALID_UPLOAD' ? 'Choose a supported file within the 8 MB limit.' : 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  async function removeFile() {
    setError('');
    setBusy(true);
    try {
      await onDelete();
    } catch {
      setError('Could not remove this file. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-upload">
      <div className="admin-upload-copy">
        <b>{translate(language, label)}</b>
        <small>{translate(language, help)}</small>
        {error && <span className="admin-inline-error">{translate(language, error)}</span>}
      </div>
      <div className="admin-upload-actions">
        {currentUrl && <a className="admin-small-button" href={getAssetUrl(currentUrl)} target="_blank" rel="noreferrer"><ArrowDownToLine size={15} />{translate(language, 'Current')}</a>}
        {currentUrl && <button className="admin-small-button admin-small-button--danger" onClick={removeFile} type="button" disabled={busy}><Trash2 size={14} />{translate(language, 'Remove')}</button>}
        <label className="admin-small-button admin-file-label">
          {busy ? <LoaderCircle className="admin-spinner" size={15} /> : <Upload size={15} />}
          {translate(language, currentUrl ? 'Replace' : 'Upload')}
          <input type="file" accept={accept} onChange={submitFile} disabled={busy} />
        </label>
      </div>
    </div>
  );
}

function LoginScreen({ onLogin, busy, error, language, setLanguage, theme, setTheme }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function submit(event) {
    event.preventDefault();
    onLogin(email, password);
  }

  return (
    <main className="admin-auth-page" data-admin-theme={theme}>
      <div className="admin-auth-card">
        <div className="admin-auth-tools"><a className="admin-wordmark" href="/">A<span>.</span></a><div className="admin-auth-switchers"><ThemeSwitcher language={language} theme={theme} setTheme={setTheme} /><LanguageSwitcher language={language} setLanguage={setLanguage} /></div></div>
        <span className="admin-kicker"><ShieldCheck size={14} />{translate(language, 'OWNER ACCESS')}</span>
        <h1>{translate(language, 'Welcome back.')}</h1>
        <p>{translate(language, 'Sign in to manage your portfolio.')}</p>
        <ErrorNotice language={language}>{error}</ErrorNotice>
        <form className="admin-form" onSubmit={submit}>
          <label>{translate(language, 'Gmail address')}<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>{translate(language, 'Password')}<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <button className="admin-primary-button" disabled={busy}>{busy ? <LoaderCircle className="admin-spinner" size={17} /> : null}{translate(language, 'Sign in')}<ChevronRight size={17} /></button>
        </form>
        <a className="admin-back-link" href="/"><ArrowLeft size={14} />{translate(language, 'Back to portfolio')}</a>
      </div>
    </main>
  );
}

function MetricCard({ label, value, note, icon: Icon, language }) {
  return (
    <article className="admin-metric">
      <span className="admin-metric-icon"><Icon size={18} /></span>
      <span className="admin-metric-label">{translate(language, label)}</span>
      <strong>{Number(value || 0).toLocaleString(language === 'am' ? 'am-ET' : 'en-US')}</strong>
      <small>{translate(language, note)}</small>
    </article>
  );
}

function Overview({ dashboard, analytics, onNavigate, language, now }) {
  const dateLocale = language === 'am' ? 'am-ET' : 'en-US';
  const days = useMemo(() => {
    const values = new Map();
    analytics.daily.filter((row) => row.eventType === 'page_view').forEach((row) => {
      const key = String(row.day).slice(0, 10);
      values.set(key, (values.get(key) || 0) + Number(row.hits));
    });
    return getRecentAddisCalendarDays(14, now)
      .map(({ date, key }) => ({ date, key, value: values.get(key) || 0 }));
  }, [analytics.daily, now]);
  const peak = Math.max(1, ...days.map((day) => day.value));

  return (
    <>
      <div className="admin-metrics">
        <MetricCard language={language} label="Portfolio visits" value={analytics.totals.page_view} note="All-time anonymous page views" icon={Users} />
        <MetricCard language={language} label="Contact link clicks" value={analytics.totals.contact_click} note="All-time contact link clicks" icon={ArrowDownToLine} />
        <MetricCard language={language} label="Messages" value={dashboard.totalMessages} note="Stored contact submissions" icon={Mail} />
        <MetricCard language={language} label="Published projects" value={dashboard.publishedProjects} note="Visible on your portfolio" icon={FolderKanban} />
      </div>
      <section className="admin-panel admin-chart-panel">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'LAST TWO WEEKS')}</span><h2>{translate(language, 'Portfolio activity')}</h2></div><button className="admin-text-button" onClick={() => onNavigate('analytics')}>{translate(language, 'View analytics')}<ChevronRight size={15} /></button></div>
        <div className="admin-chart" aria-label={translate(language, 'Daily aggregate page views for the past fourteen days')}>
          {days.map(({ date, key, value }) => <div className="admin-chart-column" key={key} title={translate(language, '{date}: {count} page views', { date: formatAddisDate(date, dateLocale, { year: 'numeric', month: 'long', day: 'numeric' }), count: value })}><span className="admin-chart-bar" style={{ height: `${Math.max(4, (value / peak) * 100)}%` }} /><small>{formatAddisDate(date, dateLocale, { weekday: 'narrow' })}</small></div>)}
        </div>
        <p className="admin-privacy"><ShieldCheck size={14} />{translate(language, 'Analytics use anonymous daily counters only. No visitor IDs, IP addresses, or device details are stored.')}</p>
      </section>
      <div className="admin-panel admin-quick-actions">
        <h2>{translate(language, 'Quick actions')}</h2>
        <button onClick={() => onNavigate('projects')}><Plus size={16} />{translate(language, 'Add or update a project')}</button>
        <button onClick={() => onNavigate('profile')}><FileImage size={16} />{translate(language, 'Update portfolio photo or CV')}</button>
        <button onClick={() => onNavigate('messages')}><Mail size={16} />{translate(language, 'Review contact messages')}</button>
      </div>
    </>
  );
}

function ProjectsView({ projects, reload, notify, language }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(blankProject);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function edit(project) {
    setEditingId(project.id);
    setDraft(toProjectDraft(project));
    setError('');
  }

  async function save(event) {
    event.preventDefault();
    const existingId = editingId;
    const payload = {
      ...draft,
      technologies: draft.technologies.split(',').map((item) => item.trim()).filter(Boolean),
      displayOrder: Number(draft.displayOrder),
    };
    setBusy(true);
    setError('');
    try {
      await adminApi.saveProject(payload, existingId);
      await reload();
      setEditingId(null);
      setDraft(blankProject);
      notify('Project saved.');
    } catch (saveError) {
      setError(saveError.message === 'VALIDATION_ERROR' ? 'Some fields need attention. Check both language versions and project ID.' : 'Could not save this project.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(project) {
    if (!window.confirm(translate(language, 'Permanently delete "{title}" and its screenshot?', { title: project.title }))) return;
    try {
      await adminApi.deleteProject(project.id);
      await reload();
      notify('Project deleted.');
      if (editingId === project.id) {
        setEditingId(null);
        setDraft(blankProject);
      }
    } catch {
      setError('Could not delete the project.');
    }
  }

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="admin-projects-layout">
      <section className="admin-panel admin-project-list">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'PORTFOLIO WORK')}</span><h2>{translate(language, 'Projects')}</h2></div><button className="admin-outline-button" onClick={() => { setEditingId(null); setDraft(blankProject); }}><Plus size={15} />{translate(language, 'New')}</button></div>
        <div className="admin-project-rows">
          {projects.map((project) => <article className={`admin-project-row${editingId === project.id ? ' is-selected' : ''}`} key={project.id}>
            <span className={`admin-project-thumb admin-project-thumb--${project.theme === 'blue' ? 'gold-bright' : 'gold'}`}>{project.imageAvailable ? <img src={getAssetUrl(`/api/assets/project-${project.id}-screenshot`)} alt="" /> : <FolderKanban size={18} />}</span>
            <span className="admin-project-row-copy"><b>{language === 'am' ? project.titleAm || project.title : project.title}</b><small>{translate(language, project.published ? 'Published' : 'Draft')} · {project.technologies.slice(0, 3).join(', ')}</small></span>
            <button className="admin-icon-action" onClick={() => edit(project)} aria-label={translate(language, 'Edit {title}', { title: language === 'am' ? project.titleAm || project.title : project.title })}><ChevronRight size={17} /></button>
            <button className="admin-icon-action admin-icon-action--danger" onClick={() => remove(project)} aria-label={translate(language, 'Delete {title}', { title: language === 'am' ? project.titleAm || project.title : project.title })}><Trash2 size={15} /></button>
          </article>)}
          {!projects.length && <p className="admin-muted">{translate(language, 'No projects yet. Add your first project.')}</p>}
        </div>
      </section>
      <section className="admin-panel admin-project-editor">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'PROJECT DETAILS')}</span><h2>{translate(language, editingId ? 'Edit project' : 'Create project')}</h2></div>{editingId && <button className="admin-icon-action" onClick={() => { setEditingId(null); setDraft(blankProject); }} aria-label={translate(language, 'Close project editor')}><X size={16} /></button>}</div>
        <ErrorNotice language={language}>{error}</ErrorNotice>
        <form className="admin-form admin-form-grid" onSubmit={save}>
          <label>{translate(language, 'Project ID (URL-safe)')}<input value={draft.id} onChange={(event) => update('id', event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} required disabled={Boolean(editingId)} placeholder="my-project-name" /></label>
          <label>{translate(language, 'Project type · English')}<input value={draft.projectType} onChange={(event) => update('projectType', event.target.value)} required /></label>
          <label>{translate(language, 'Project type · Amharic')}<input lang="am" value={draft.projectTypeAm} onChange={(event) => update('projectTypeAm', event.target.value)} required /></label>
          <label>{translate(language, 'Title · English')}<input value={draft.title} onChange={(event) => update('title', event.target.value)} required /></label>
          <label>{translate(language, 'Title · Amharic')}<input lang="am" value={draft.titleAm} onChange={(event) => update('titleAm', event.target.value)} required /></label>
          <label>{translate(language, 'Description · English')}<textarea value={draft.description} onChange={(event) => update('description', event.target.value)} required /></label>
          <label>{translate(language, 'Description · Amharic')}<textarea lang="am" value={draft.descriptionAm} onChange={(event) => update('descriptionAm', event.target.value)} required /></label>
          <label className="admin-field-wide">{translate(language, 'Technologies (comma separated)')}<input value={draft.technologies} onChange={(event) => update('technologies', event.target.value)} required /></label>
          <label>{translate(language, 'GitHub URL (optional)')}<input type="url" value={draft.githubUrl} onChange={(event) => update('githubUrl', event.target.value)} placeholder="https://github.com/…" /></label>
          <label>{translate(language, 'Live demo URL (optional)')}<input type="url" value={draft.liveUrl} onChange={(event) => update('liveUrl', event.target.value)} placeholder="https://…" /></label>
          <label>{translate(language, 'Card color')}<select value={draft.theme} onChange={(event) => update('theme', event.target.value)}><option value="violet">{translate(language, 'Deep gold')}</option><option value="blue">{translate(language, 'Bright gold')}</option></select></label>
          <label>{translate(language, 'Display order')}<input type="number" min="0" max="999" value={draft.displayOrder} onChange={(event) => update('displayOrder', event.target.value)} /></label>
          <label className="admin-checkbox"><input type="checkbox" checked={draft.published} onChange={(event) => update('published', event.target.checked)} />{translate(language, 'Show on the public portfolio')}</label>
          <button className="admin-primary-button admin-field-wide" disabled={busy}>{busy ? <LoaderCircle className="admin-spinner" size={16} /> : <Save size={16} />}{translate(language, editingId ? 'Save changes' : 'Create project')}</button>
        </form>
        {editingId && <FileUpload language={language} label="Project screenshot" accept="image/jpeg,image/png,image/webp" currentUrl={projects.find((item) => item.id === editingId)?.imageAvailable ? `/api/assets/project-${editingId}-screenshot` : ''} onUpload={async (file) => { await adminApi.uploadAsset(`project-${editingId}-screenshot`, file); await reload(); notify('Screenshot uploaded.'); }} onDelete={async () => { await adminApi.deleteAsset(`project-${editingId}-screenshot`); await reload(); notify('Screenshot removed.'); }} help="JPEG, PNG or WebP · up to 8 MB" />}
      </section>
    </div>
  );
}

const blankCertificate = {
  id: '',
  title: '',
  titleAm: '',
  issuer: '',
  issuerAm: '',
  description: '',
  descriptionAm: '',
  issuedOn: '',
  credentialUrl: '',
  displayOrder: '0',
  published: true,
};

function toCertificateDraft(certificate) {
  return {
    id: certificate.id,
    title: certificate.title,
    titleAm: certificate.titleAm || '',
    issuer: certificate.issuer,
    issuerAm: certificate.issuerAm || '',
    description: certificate.description || '',
    descriptionAm: certificate.descriptionAm || '',
    issuedOn: certificate.issuedOn ? String(certificate.issuedOn).slice(0, 10) : '',
    credentialUrl: certificate.credentialUrl || '',
    displayOrder: String(certificate.displayOrder),
    published: certificate.published,
  };
}

function CertificatesView({ certificates, reload, notify, language }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(blankCertificate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function edit(certificate) {
    setEditingId(certificate.id);
    setDraft(toCertificateDraft(certificate));
    setError('');
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const saved = await adminApi.saveCertificate({
        ...draft,
        displayOrder: Number(draft.displayOrder),
      }, editingId);
      await reload();
      setEditingId(saved.id);
      setDraft(toCertificateDraft(saved));
      notify('Certificate saved.');
    } catch (saveError) {
      setError(saveError.message === 'VALIDATION_ERROR' ? 'Check the certificate ID, English and Amharic fields, and date.' : 'Could not save this certificate.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(certificate) {
    if (!window.confirm(translate(language, 'Permanently delete "{title}" and its file?', { title: certificate.title }))) return;
    try {
      await adminApi.deleteCertificate(certificate.id);
      await reload();
      if (editingId === certificate.id) {
        setEditingId(null);
        setDraft(blankCertificate);
      }
      notify('Certificate deleted.');
    } catch {
      setError('Could not delete the certificate.');
    }
  }

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  const currentCertificate = certificates.find((item) => item.id === editingId);
  const assetKey = editingId ? `certificate-${editingId}-asset` : '';
  return (
    <div className="admin-projects-layout">
      <section className="admin-panel admin-project-list">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'CREDENTIALS')}</span><h2>{translate(language, 'Certificates')}</h2></div><button className="admin-outline-button" onClick={() => { setEditingId(null); setDraft(blankCertificate); setError(''); }}><Plus size={15} />{translate(language, 'New')}</button></div>
        <div className="admin-project-rows">
          {certificates.map((certificate) => <article className={`admin-project-row${editingId === certificate.id ? ' is-selected' : ''}`} key={certificate.id}>
            <span className="admin-project-thumb">{certificate.assetAvailable ? <FileImage size={18} /> : <ShieldCheck size={18} />}</span>
            <span className="admin-project-row-copy"><b>{language === 'am' ? certificate.titleAm || certificate.title : certificate.title}</b><small>{language === 'am' ? certificate.issuerAm || certificate.issuer : certificate.issuer} · {translate(language, certificate.published ? 'Published' : 'Draft')}</small></span>
            <button className="admin-icon-action" onClick={() => edit(certificate)} aria-label={translate(language, 'Edit {title}', { title: language === 'am' ? certificate.titleAm || certificate.title : certificate.title })}><ChevronRight size={17} /></button>
            <button className="admin-icon-action admin-icon-action--danger" onClick={() => remove(certificate)} aria-label={translate(language, 'Delete {title}', { title: language === 'am' ? certificate.titleAm || certificate.title : certificate.title })}><Trash2 size={15} /></button>
          </article>)}
          {!certificates.length && <p className="admin-muted">{translate(language, 'No certificates yet. Add only credentials you have earned.')}</p>}
        </div>
      </section>
      <section className="admin-panel admin-project-editor">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'CERTIFICATE DETAILS')}</span><h2>{translate(language, editingId ? 'Edit certificate' : 'Add certificate')}</h2></div>{editingId && <button className="admin-icon-action" onClick={() => { setEditingId(null); setDraft(blankCertificate); }} aria-label={translate(language, 'Close certificate editor')}><X size={16} /></button>}</div>
        <ErrorNotice language={language}>{error}</ErrorNotice>
        <form className="admin-form admin-form-grid" onSubmit={save}>
          <label>{translate(language, 'Certificate ID')}<input value={draft.id} onChange={(event) => update('id', event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} required disabled={Boolean(editingId)} placeholder="certificate-name" /></label>
          <label>{translate(language, 'Title · English')}<input value={draft.title} onChange={(event) => update('title', event.target.value)} required /></label>
          <label>{translate(language, 'Title · Amharic')}<input lang="am" value={draft.titleAm} onChange={(event) => update('titleAm', event.target.value)} required /></label>
          <label>{translate(language, 'Issuer · English')}<input value={draft.issuer} onChange={(event) => update('issuer', event.target.value)} required /></label>
          <label>{translate(language, 'Issuer · Amharic')}<input lang="am" value={draft.issuerAm} onChange={(event) => update('issuerAm', event.target.value)} required /></label>
          <label>{translate(language, 'Description · English')}<textarea value={draft.description} onChange={(event) => update('description', event.target.value)} /></label>
          <label>{translate(language, 'Description · Amharic')}<textarea lang="am" value={draft.descriptionAm} onChange={(event) => update('descriptionAm', event.target.value)} /></label>
          <label>{translate(language, 'Issue date')}<input type="date" value={draft.issuedOn} onChange={(event) => update('issuedOn', event.target.value)} /></label>
          <label>{translate(language, 'Credential URL (optional)')}<input type="url" value={draft.credentialUrl} onChange={(event) => update('credentialUrl', event.target.value)} placeholder="https://…" /></label>
          <label>{translate(language, 'Display order')}<input type="number" min="0" max="999" value={draft.displayOrder} onChange={(event) => update('displayOrder', event.target.value)} /></label>
          <label className="admin-checkbox"><input type="checkbox" checked={draft.published} onChange={(event) => update('published', event.target.checked)} />{translate(language, 'Show on the public portfolio')}</label>
          <button className="admin-primary-button admin-field-wide" disabled={busy}>{busy ? <LoaderCircle className="admin-spinner" size={16} /> : <Save size={16} />}{translate(language, editingId ? 'Save changes' : 'Add certificate')}</button>
        </form>
        {editingId && <FileUpload language={language} label="Certificate file" accept="image/jpeg,image/png,image/webp,application/pdf" currentUrl={currentCertificate?.assetAvailable ? `/api/assets/${assetKey}` : ''} onUpload={async (file) => { await adminApi.uploadAsset(assetKey, file); await reload(); notify('Certificate file uploaded.'); }} onDelete={async () => { await adminApi.deleteAsset(assetKey); await reload(); notify('Certificate file removed.'); }} help="Image or PDF · up to 8 MB" />}
      </section>
    </div>
  );
}

function ProfileView({ profile, onSaved, notify, language }) {
  const [draft, setDraft] = useState(() => toProfileDraft(profile));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => setDraft(toProfileDraft(profile)), [profile]);

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }
  function updateLocalized(field, contentLanguage, value) {
    setDraft((current) => ({ ...current, [field]: { ...current[field], [contentLanguage]: value } }));
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const updated = await adminApi.saveProfile(toProfilePayload(draft));
      onSaved(updated);
      notify('Portfolio content saved.');
    } catch (saveError) {
      setError(saveError.message === 'VALIDATION_ERROR' ? 'Review the fields: both language versions are required, and each list item needs its own line.' : 'Could not save portfolio content.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-profile-layout">
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'PUBLIC PORTFOLIO')}</span><h2>{translate(language, 'Personal information')}</h2></div></div>
        <ErrorNotice language={language}>{error}</ErrorNotice>
        <form className="admin-form admin-form-grid" onSubmit={save}>
          <label>{translate(language, 'Full name')}<input value={draft.name} onChange={(event) => update('name', event.target.value)} required /></label>
          <label>{translate(language, 'Professional title')}<input value={draft.title} onChange={(event) => update('title', event.target.value)} required /></label>
          <label>{translate(language, 'Contact Gmail')}<input type="email" value={draft.email} onChange={(event) => update('email', event.target.value)} required /></label>
          <label>{translate(language, 'Phone')}<input value={draft.phone} onChange={(event) => update('phone', event.target.value)} required /></label>
          <label>{translate(language, 'GPA')}<input value={draft.gpa} onChange={(event) => update('gpa', event.target.value)} required /></label>
          <div className="admin-localized-pair admin-field-wide"><b>{translate(language, 'University')}</b>{['en', 'am'].map((lang) => <label key={lang}>{translate(language, lang === 'en' ? 'English' : 'Amharic')}<input lang={lang} value={draft.university[lang]} onChange={(event) => updateLocalized('university', lang, event.target.value)} required /></label>)}</div>
          <div className="admin-localized-pair admin-field-wide"><b>{translate(language, 'Degree')}</b>{['en', 'am'].map((lang) => <label key={lang}>{translate(language, lang === 'en' ? 'English' : 'Amharic')}<input lang={lang} value={draft.degree[lang]} onChange={(event) => updateLocalized('degree', lang, event.target.value)} required /></label>)}</div>
          <div className="admin-localized-pair admin-field-wide"><b>{translate(language, 'Location')}</b>{['en', 'am'].map((lang) => <label key={lang}>{translate(language, lang === 'en' ? 'English' : 'Amharic')}<input lang={lang} value={draft.location[lang]} onChange={(event) => updateLocalized('location', lang, event.target.value)} required /></label>)}</div>
          <div className="admin-localized-pair admin-field-wide"><b>{translate(language, 'About introduction')}</b>{['en', 'am'].map((lang) => <label key={lang}>{translate(language, lang === 'en' ? 'English' : 'Amharic')}<textarea lang={lang} value={draft.aboutIntro[lang]} onChange={(event) => updateLocalized('aboutIntro', lang, event.target.value)} required /></label>)}</div>
          <div className="admin-localized-pair admin-field-wide"><b>{translate(language, 'About details')}</b>{['en', 'am'].map((lang) => <label key={lang}>{translate(language, lang === 'en' ? 'English' : 'Amharic')}<textarea lang={lang} value={draft.aboutBody[lang]} onChange={(event) => updateLocalized('aboutBody', lang, event.target.value)} required /></label>)}</div>
          <div className="admin-localized-pair admin-field-wide"><b>{translate(language, 'Skills · one per line')}</b>{['en', 'am'].map((lang) => <label key={lang}>{translate(language, lang === 'en' ? 'English' : 'Amharic')}<textarea lang={lang} value={draft.skills[lang]} onChange={(event) => updateLocalized('skills', lang, event.target.value)} required /></label>)}</div>
          <div className="admin-localized-pair admin-field-wide"><b>{translate(language, 'Interests · one per line')}</b>{['en', 'am'].map((lang) => <label key={lang}>{translate(language, lang === 'en' ? 'English' : 'Amharic')}<textarea lang={lang} value={draft.interests[lang]} onChange={(event) => updateLocalized('interests', lang, event.target.value)} required /></label>)}</div>
          <button className="admin-primary-button admin-field-wide" disabled={busy}>{busy ? <LoaderCircle className="admin-spinner" size={16} /> : <Save size={16} />}{translate(language, 'Save portfolio content')}</button>
        </form>
      </section>
      <section className="admin-panel admin-assets-panel">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'MEDIA LIBRARY')}</span><h2>{translate(language, 'Portfolio files')}</h2></div></div>
        <FileUpload language={language} label="Profile photo" accept="image/jpeg,image/png,image/webp" currentUrl={profile.photoUrl} onUpload={async (file) => { await adminApi.uploadAsset('profile-photo', file); await onSaved(await adminApi.profile()); notify('Profile photo updated.'); }} onDelete={async () => { await adminApi.deleteAsset('profile-photo'); await onSaved(await adminApi.profile()); notify('Profile photo removed.'); }} help="JPEG, PNG or WebP · up to 8 MB" />
        <FileUpload language={language} label="Curriculum vitae" accept="application/pdf" currentUrl={profile.cvUrl} onUpload={async (file) => { await adminApi.uploadAsset('cv', file); await onSaved(await adminApi.profile()); notify('CV uploaded and enabled on the portfolio.'); }} onDelete={async () => { await adminApi.deleteAsset('cv'); await onSaved(await adminApi.profile()); notify('CV removed; download button disabled.'); }} help="PDF only · up to 8 MB" />
      </section>
    </div>
  );
}

function MessagesView({ messages, language }) {
  const dateLocale = language === 'am' ? 'am-ET' : 'en-US';
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'INCOMING')}</span><h2>{translate(language, 'Contact messages')}</h2></div><span className="admin-count">{messages.length}</span></div>
      <div className="admin-message-list">
        {messages.map((message) => <article className="admin-message" key={message.id}>
          <div className="admin-message-heading"><span className="admin-avatar">{message.name.trim().charAt(0).toUpperCase()}</span><div><b>{message.name}</b><small>{formatAddisDate(message.createdAt, dateLocale, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small></div><a className="admin-small-button" href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}><Mail size={14} />{translate(language, 'Reply')}</a></div>
          <h3>{message.subject}</h3>
          <a className="admin-message-email" href={`mailto:${message.email}`}>{message.email}</a>
          <p>{message.message}</p>
        </article>)}
        {!messages.length && <p className="admin-muted">{translate(language, 'No contact messages yet.')}</p>}
      </div>
    </section>
  );
}

function AnalyticsView({ analytics, language }) {
  const pages = useMemo(() => analytics.daily.reduce((result, row) => {
    result[row.pagePath] = (result[row.pagePath] || 0) + Number(row.hits);
    return result;
  }, {}), [analytics.daily]);
  return (
    <div className="admin-analytics-layout">
      <section className="admin-metrics">
        <MetricCard language={language} label="Page views" value={analytics.totals.page_view} note="All-time aggregate page views" icon={Users} />
        <MetricCard language={language} label="Contact clicks" value={analytics.totals.contact_click} note="All-time aggregate contact clicks" icon={Mail} />
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><span className="admin-kicker">{translate(language, 'AGGREGATE COUNTS')}</span><h2>{translate(language, 'Traffic by page')}</h2></div></div>
        {Object.entries(pages).sort((a, b) => b[1] - a[1]).map(([page, hits]) => <div className="admin-traffic-row" key={page}><span>{page}</span><b>{hits.toLocaleString(language === 'am' ? 'am-ET' : 'en-US')}</b><div><i style={{ width: `${Math.max(4, (hits / Math.max(1, ...Object.values(pages))) * 100)}%` }} /></div></div>)}
        {!Object.keys(pages).length && <p className="admin-muted">{translate(language, 'Traffic summaries will appear as visitors browse the portfolio.')}</p>}
        <p className="admin-privacy"><ShieldCheck size={14} />{translate(language, 'Only event totals by calendar day and page path are saved. No analytics cookies, unique identifiers, IPs, user agents or referrers are collected.')}</p>
      </section>
    </div>
  );
}

export default function AdminDashboard() {
  const [language, setLanguage] = useState(readAdminLanguage);
  const [theme, setTheme] = useState(readAdminTheme);
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [auth, setAuth] = useState('checking');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState({ totals: { page_view: 0, contact_click: 0 }, daily: [] });
  const [projects, setProjects] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [profile, setProfile] = useState(null);
  const [messages, setMessages] = useState([]);
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.title = translate(language, 'Portfolio Admin | Abebech Tiruye');
    document.documentElement.lang = language;
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';
  }, [language]);

  useEffect(() => {
    try {
      window.localStorage.setItem(languageStorageKey, language);
    } catch {
      // The selected language remains active for this page even if storage is unavailable.
    }
  }, [language]);

  useEffect(() => {
    try {
      window.localStorage.setItem(themeStorageKey, theme);
    } catch {
      // The selected theme remains active for this page even if storage is unavailable.
    }
  }, [theme]);

  const loadData = useCallback(async () => {
    setLoadError('');
    const [dashboardData, analyticsData, projectData, certificateData, profileData, messageData] = await Promise.all([
      adminApi.dashboard(),
      adminApi.analytics(),
      adminApi.projects(),
      adminApi.certificates(),
      adminApi.profile(),
      adminApi.messages(),
    ]);
    setDashboard(dashboardData);
    setAnalytics(analyticsData);
    setProjects(projectData);
    setCertificates(certificateData);
    setProfile(profileData);
    setMessages(messageData);
  }, []);

  useEffect(() => {
    adminApi.session()
      .then(() => {
        setAuth('authenticated');
        return loadData().catch(() => setLoadError('Dashboard data could not be loaded. Check the API and database connection.'));
      })
      .catch((error) => {
        if (error.status === 401) {
          setAuth('anonymous');
          return;
        }
        setAuth(error.status === 503 ? 'unavailable' : 'anonymous');
        setAuthError(getAuthErrorMessage(error));
      });
  }, [loadData]);

  async function signIn(email, password) {
    setBusy(true);
    setAuthError('');
    try {
      await adminApi.login(email, password);
      setAuth('authenticated');
      try {
        await loadData();
      } catch {
        setLoadError('Signed in, but dashboard data could not be loaded. Check the API and database connection.');
      }
    } catch (error) {
      setAuthError(getAuthErrorMessage(error));
      setAuth('anonymous');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    try {
      await adminApi.logout();
      setAuth('anonymous');
      setDashboard(null);
      setProfile(null);
      setProjects([]);
      setCertificates([]);
      setMessages([]);
    } catch {
      setLoadError('Could not end the session. Please retry after checking the API connection.');
    }
  }

  async function refresh() {
    try {
      await loadData();
    } catch {
      setLoadError('Dashboard data could not be refreshed.');
    }
  }

  function notify(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  }

  if (auth === 'checking') {
    return <main className="admin-loading" data-admin-theme={theme}><LoaderCircle className="admin-spinner" size={22} />{translate(language, 'Checking secure session…')}</main>;
  }
  if (auth !== 'authenticated') {
    return <LoginScreen onLogin={signIn} busy={busy} error={authError} language={language} setLanguage={setLanguage} theme={theme} setTheme={setTheme} />;
  }

  const current = navigation.find((item) => item.id === section) || navigation[0];
  const CurrentIcon = current.icon;
  return (
    <div className="admin-shell" data-admin-theme={theme}>
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/"><span className="admin-brand-mark">A<span>.</span></span><span>abebech<span className="admin-brand-dot">.</span><small>{translate(language, 'PORTFOLIO ADMIN')}</small></span></a>
        <div className="admin-side-label">{translate(language, 'WORKSPACE')}</div>
        <nav className="admin-side-nav" aria-label={translate(language, 'Admin dashboard navigation')}>
          {navigation.map(({ id, label, icon: Icon }) => <button key={id} className={section === id ? 'is-active' : ''} onClick={() => setSection(id)}><Icon size={17} />{translate(language, label)}{section === id && <ChevronRight className="admin-nav-chevron" size={15} />}</button>)}
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-owner-card"><span><ShieldCheck size={16} /></span><div><b>{translate(language, 'Owner access')}</b><small>{translate(language, 'Secure session active')}</small></div><i /></div>
          <a className="admin-view-site" href="/"><ArrowLeft size={15} />{translate(language, 'View live portfolio')}</a>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar"><div className="admin-breadcrumb"><span>{translate(language, 'Workspace')}</span><ChevronRight size={14} /><b>{translate(language, current.label)}</b></div><div className="admin-top-actions"><ThemeSwitcher language={language} theme={theme} setTheme={setTheme} /><LanguageSwitcher language={language} setLanguage={setLanguage} /><span className="admin-secure-pill"><i />{translate(language, 'Private dashboard')}</span><button className="admin-logout" onClick={signOut}><LogOut size={15} />{translate(language, 'Sign out')}</button></div></header>
        <div className="admin-content">
          <div className="admin-page-heading"><div><span className="admin-kicker">ABEBECH TIRUYE · {translate(language, 'ADMIN')}</span><h1>{translate(language, section === 'overview' ? 'Good to see you.' : current.label)}</h1><p>{translate(language, section === 'overview' ? 'A quick look at your portfolio and activity.' : 'Manage and update your portfolio workspace.')}</p></div><div className="admin-date" aria-label="Current time in Addis Ababa"><time dateTime={currentTime.toISOString()}>{formatAddisDate(currentTime, 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</time><time dateTime={currentTime.toISOString()}>{formatAddisDate(currentTime, 'en-US', { hour: '2-digit', minute: '2-digit', hour12: true })} (EAT)</time></div></div>
          <ErrorNotice language={language}>{loadError}</ErrorNotice>
          {notice && <p className="admin-notice admin-notice--success" role="status"><Check size={15} />{translate(language, notice)}</p>}
          {section === 'overview' && dashboard && <Overview dashboard={dashboard} analytics={analytics} onNavigate={setSection} language={language} now={currentTime} />}
          {section === 'projects' && <ProjectsView projects={projects} reload={refresh} notify={notify} language={language} />}
          {section === 'certificates' && <CertificatesView certificates={certificates} reload={refresh} notify={notify} language={language} />}
          {section === 'profile' && profile && <ProfileView profile={profile} onSaved={setProfile} notify={notify} language={language} />}
          {section === 'messages' && <MessagesView messages={messages} language={language} />}
          {section === 'analytics' && <AnalyticsView analytics={analytics} language={language} />}
          <footer className="admin-footer"><span>{translate(language, 'Portfolio Admin')}</span><span><ShieldCheck size={13} />{translate(language, 'Owner-only · encrypted session')}</span></footer>
        </div>
      </main>
    </div>
  );
}
