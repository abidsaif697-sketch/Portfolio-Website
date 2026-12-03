import { motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../hooks/useLocale';
import { useAdmin } from '../hooks/useAdmin';
import ProjectModal from './ProjectModal';
import Rich from './Rich';
import { PROJECT_GROUPS, projectGroups, visibleProjects } from '../data/siteModel';
import { previewFor } from '../data/previews';
import WorkSlides from './WorkSlides';
import './Work.css';

const FIRST_COUNT = 12;
const GROUP_LABEL = { uiux: 'filterUiux', social: 'filterSocial', branding: 'filterBranding', concepts: 'filterConcepts' };

// "Bfare: Brand Guidelines" reads as "Bfare" in the list; the industry sits beside it.
const shortName = title => title.split(/[:：]/)[0].trim();
const small = project => previewFor(project, import.meta.env.BASE_URL);
// Each project lends its own colour to the row and preview while it is active.
const tint = project => ({ '--tint': project.accent || 'var(--accent)' });

function Row({ project, number, active, onActivate, onOpen }) {
  return (
    <li className={active ? 'work-row active' : 'work-row'} style={tint(project)}>
      <button type="button" onPointerEnter={onActivate} onFocus={onActivate} onClick={() => onOpen(project)}>
        <span className="work-num" aria-hidden="true">{String(number).padStart(2, '0')}</span>
        {/* Small cover for touch screens, where there is nothing to hover. */}
        <img className="work-thumb" src={small(project).cover} alt="" loading="lazy" decoding="async" />
        <span className="work-name">{shortName(project.title)}</span>
        <small>{project.industry || project.category}</small>
      </button>
    </li>
  );
}

function Preview({ project, viewLabel, onOpen }) {
  const { cover, pages } = small(project);
  return (
    <aside className="work-preview" style={tint(project)}>
      <WorkSlides key={project.id} project={project} cover={cover} onOpen={onOpen} />
      {pages.length > 0 && (
        <button type="button" className="work-pages" onClick={() => onOpen(project)} tabIndex={-1} aria-hidden="true">
          {pages.map(src => <img key={src} src={src} alt="" decoding="async" />)}
        </button>
      )}
      <h3>{project.title}</h3>
      <p>{project.desc}</p>
      <button type="button" className="work-view" onClick={() => onOpen(project)}>{viewLabel}</button>
    </aside>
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
  const [activeId, setActiveId] = useState(null);
  const [modalProject, setModalProject] = useState(null);

  const projects = visibleProjects(content.projects);
  // Groups come from the English wording, so they match in both languages.
  const groupsById = new Map(english.map(p => [p.id, projectGroups(p)]));
  const inGroup = (project, group) => groupsById.get(project.id)?.includes(group);
  const groups = PROJECT_GROUPS.filter(group => projects.some(p => inGroup(p, group)));

  const list = projects.filter(p => filter === 'all' || inGroup(p, filter));
  const canExpand = list.length > FIRST_COUNT;
  const shown = expanded ? list : list.slice(0, FIRST_COUNT);
  const active = shown.find(p => p.id === activeId) || shown[0];

  // Fetch the small previews before the first hover, so the frame is never empty.
  const wanted = inView ? shown.flatMap(p => { const s = small(p); return [s.cover, ...s.pages]; }).join('\n') : '';
  useEffect(() => {
    if (!wanted || !window.matchMedia('(min-width: 901px)').matches) return;
    wanted.split('\n').forEach(src => { new Image().src = src; });
  }, [wanted]);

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

      {active && (
        <div className="work-index">
          <ol className="work-list">
            {shown.map((project, i) => (
              <Row key={project.id} project={project} number={i + 1} active={project.id === active.id}
                onActivate={() => setActiveId(project.id)} onOpen={setModalProject} />
            ))}
          </ol>
          <Preview project={active} viewLabel={t.viewProject} onOpen={setModalProject} />
        </div>
      )}

      {canExpand && (
        <button type="button" className="work-more" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>
          {expanded ? t.showLess : `${t.showAll} (${projects.length})`}
        </button>
      )}

      {modalProject && <ProjectModal project={modalProject} onClose={() => setModalProject(null)} />}
    </section>
  );
}
