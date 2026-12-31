import { ArrowUpRight, ExternalLink, Github, Layers3 } from 'lucide-react';
import { getAssetUrl } from '../services/api.js';

const projectSlugs = {
  'smart-restaurant-menu-order-management': 'restaurant',
  'sheba-book-salon-booking-system': 'sheba',
};

export default function ProjectCard({ project, t, language, onDetails }) {
  const slugKey = projectSlugs[project.id];
  const translated = slugKey ? t.projects.projectsData[slugKey] : null;
  const title = language === 'am' ? project.titleAm || translated?.title || project.title : project.title;
  const description = language === 'am' ? project.descriptionAm || translated?.description || project.description : project.description;
  const type = language === 'am' ? project.projectTypeAm || translated?.type || project.projectType : project.projectType;
  const goldFinish = project.theme === 'blue' ? 'gold-bright' : 'gold';

  return (
    <article className="project-card">
      <div className={`project-art project-art--${goldFinish}`}>
        {project.imageAvailable ? (
          <img className="project-screenshot" src={getAssetUrl(`/api/assets/project-${project.id}-screenshot`)} alt={title} loading="lazy" />
        ) : (
          <>
            <div className="project-art-grid" />
            <div className="project-mockup">
              {project.id === 'smart-restaurant-menu-order-management' ? (
                <div className="restaurant-mock">
                  <div className="mock-top"><span className="mock-logo">{t.projects.artwork.menu}<span>+</span></span><i /><i /></div>
                  <div className="mock-title">{t.projects.artwork.restaurantTitle}</div>
                  <div className="mock-food-row"><span>🍲</span><span>🥗</span><span>🥘</span></div>
                  <div className="mock-lines"><i /><i /></div>
                </div>
              ) : (
                <div className="salon-mock">
                  <div className="salon-sparkle">✳</div>
                  <span className="salon-label">{t.projects.artwork.moment}</span>
                  <div className="salon-heading">{t.projects.artwork.salonTitle}</div>
                  <div className="salon-booking">{t.projects.artwork.bookAppointment} <ArrowUpRight size={12} /></div>
                </div>
              )}
            </div>
          </>
        )}
        <span className="project-art-index">{project.id === 'smart-restaurant-menu-order-management' ? '01' : '02'}</span>
      </div>
      <div className="project-card-content">
        <div className="project-meta"><span><Layers3 size={13} />{type}</span><span className="project-arrow"><ArrowUpRight size={17} /></span></div>
        <h3>{title}</h3>
        <p>{description}</p>
        <div className="project-tech">{(project.technologies || []).map((technology) => <span key={technology}>{technology}</span>)}</div>
        <div className="project-card-actions">
          <button className="text-button" onClick={() => onDetails(project)}>{t.projects.details}<ArrowUpRight size={15} /></button>
          {project.githubUrl && <a className="project-link" href={project.githubUrl} target="_blank" rel="noreferrer" aria-label={`${t.projects.github}: ${title}`}><Github size={16} /></a>}
          {project.liveUrl && <a className="project-link" href={project.liveUrl} target="_blank" rel="noreferrer" aria-label={`${t.projects.liveDemo}: ${title}`}><ExternalLink size={16} /></a>}
        </div>
      </div>
    </article>
  );
}
