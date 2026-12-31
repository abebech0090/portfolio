import { useEffect, useRef } from 'react';
import { ExternalLink, Github, X } from 'lucide-react';
import { getAssetUrl } from '../services/api.js';

const projectSlugs = {
  'smart-restaurant-menu-order-management': 'restaurant',
  'sheba-book-salon-booking-system': 'sheba',
};

export default function ProjectDialog({ project, t, language, onClose }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!project) return undefined;
    const previousFocus = document.activeElement;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll('a[href], button:not(:disabled)');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('dialog-open');
    closeButtonRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('dialog-open');
      previousFocus?.focus?.();
    };
  }, [project, onClose]);

  if (!project) return null;
  const slugKey = projectSlugs[project.id];
  const translated = slugKey ? t.projects.projectsData[slugKey] : null;
  const title = language === 'am' ? project.titleAm || translated?.title || project.title : project.title;
  const description = language === 'am' ? project.descriptionAm || translated?.description || project.description : project.description;
  const projectType = language === 'am' ? project.projectTypeAm || translated?.type || project.projectType : project.projectType;

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="project-dialog" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <button className="dialog-close icon-button" ref={closeButtonRef} onClick={onClose} aria-label={t.projects.close}><X size={19} /></button>
        <p className="eyebrow">{projectType}</p>
        <h2 id="dialog-title">{title}</h2>
        {project.imageAvailable && <img className="dialog-project-image" src={getAssetUrl(`/api/assets/project-${project.id}-screenshot`)} alt={title} />}
        <p>{description}</p>
        <h3>{t.projects.technologies}</h3>
        <div className="project-tech">{(project.technologies || []).map((technology) => <span key={technology}>{technology}</span>)}</div>
        {project.githubUrl || project.liveUrl ? (
          <div className="dialog-links">
            {project.githubUrl && <a className="button button-secondary" href={project.githubUrl} target="_blank" rel="noreferrer"><Github size={16} />{t.projects.github}</a>}
            {project.liveUrl && <a className="button button-primary" href={project.liveUrl} target="_blank" rel="noreferrer">{t.projects.liveDemo}<ExternalLink size={15} /></a>}
          </div>
        ) : <p className="dialog-no-links">{t.projects.noLinks}</p>}
      </section>
    </div>
  );
}
