import { motion, useInView } from 'framer-motion';
import { useRef, useState } from 'react';
import { useLocale } from '../hooks/useLocale';
import { useAdmin } from '../hooks/useAdmin';
import ProjectModal from './ProjectModal';
import Rich from './Rich';
import { PROJECT_GROUPS, pickFeatured, projectGroups, visibleProjects } from '../data/siteModel';
import './Work.css';

const FIRST_COUNT = 9;
const GROUP_LABEL = { uiux: 'filterUiux', social: 'filterSocial', branding: 'filterBranding', concepts: 'filterConcepts' };

function Card({ project, large, viewLabel, onOpen }) {
  return (
    <li className={large ? 'work-card large' : 'work-card'}>
      {/* The title sits under the artwork so it never collides with lettering in the design. */}
      <button type="button" onClick={() => onOpen(project)}>
        <span className="work-art">
          <img src={project.image} alt="" loading="lazy" decoding="async" />
          <span className="work-view" aria-hidden="true">{viewLabel}</span>
        </span>
        <span className="work-meta">
          <small>{project.category}</small>
          <strong>{project.title}</strong>
        </span>
      </button>
    </li>
  );
}

export default function WorkSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-5% 0px' });
  const content = useLocale();
  const english = useAdmin().content.projects;
  const t = content.text;
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const [modalProject, setModalProject] = useState(null);

  const projects = visibleProjects(content.projects);
  // Groups come from the English wording, so they match in both languages.
  const groupsById = new Map(english.map(p => [p.id, projectGroups(p)]));
  const inGroup = (project, group) => groupsById.get(project.id)?.includes(group);
  const groups = PROJECT_GROUPS.filter(group => projects.some(p => inGroup(p, group)));

  const featured = filter === 'all' ? pickFeatured(projects) : [];
  const rest = projects.filter(p => !featured.includes(p) && (filter === 'all' || inGroup(p, filter)));
  const limit = filter === 'all' && !expanded ? FIRST_COUNT - featured.length : rest.length;
  const canExpand = filter === 'all' && rest.length > FIRST_COUNT - featured.length;

  return (
    <section id="work" ref={ref} className="work">
      <motion.header className="work-head" initial={{ opacity: 0, y: 40 }} animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}>
        <div>
          <p className="section-label">{t.workLabel}</p>
          <h2>
            <Rich text={t.workHeading} mark={{ WebkitTextStroke: '1.5px var(--text-light)', color: 'transparent' }} />
          </h2>
        </div>
        <p className="work-intro">{t.workIntro}</p>
      </motion.header>

      <div className="work-filters" role="group" aria-label={t.workAll}>
        {['all', ...groups].map(group => (
          <button key={group} type="button" aria-pressed={filter === group} onClick={() => setFilter(group)}>
            {group === 'all' ? t.filterAll : t[GROUP_LABEL[group]]}
          </button>
        ))}
      </div>

      {featured.length > 0 && (
        <ul className={`work-featured count-${featured.length}`}>
          {featured.map((project, i) => <Card key={project.id} project={project} large={i === 0} viewLabel={t.viewProject} onOpen={setModalProject} />)}
        </ul>
      )}
      <ul className="work-grid">
        {rest.slice(0, limit).map(project => <Card key={project.id} project={project} viewLabel={t.viewProject} onOpen={setModalProject} />)}
      </ul>

      {canExpand && (
        <button type="button" className="work-more" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>
          {expanded ? t.showLess : `${t.showAll} (${projects.length})`}
        </button>
      )}

      {modalProject && <ProjectModal project={modalProject} onClose={() => setModalProject(null)} />}
    </section>
  );
}
