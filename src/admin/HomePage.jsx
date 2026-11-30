import { Image, Layers, Mail, Palette, Plus, Rocket, Type } from 'lucide-react';
import { checkSite } from './health';
import { arabicGaps } from './locate';
import { missingParts } from './projectTools';

const ACTIONS = [
  ['projects', 'Add or edit projects', 'Drop images to create one', Layers],
  ['hero', 'Change the main photo', 'Image, brightness, text', Image],
  ['text', 'Edit page text', 'Headings, About, buttons', Type],
  ['design', 'Change the style', '50 ready-made styles', Palette],
  ['contact', 'Contact details', 'Email and message form', Mail],
];

export default function HomePage({ state, changes, goTo, onPublish }) {
  const unfinished = state.en.projects
    .map((project, i) => ({ project, i, missing: missingParts(project, state.ar.projects[i]) }))
    .filter(p => p.missing.length);
  const arabic = arabicGaps(state).length;
  const issues = checkSite(state).filter(i => i.area !== 'Content').slice(0, 5);

  return (
    <>
      <section className="card hero-card">
        <div>
          <h3>{changes.length ? `${changes.length} unpublished change${changes.length > 1 ? 's' : ''}` : 'Your site is up to date'}</h3>
          {changes.length > 0
            ? <ul>{changes.map(line => <li key={line}>{line}</li>)}</ul>
            : <p className="hint">Make a change below, then publish it.</p>}
        </div>
        <button className="btn primary" disabled={!changes.length} onClick={onPublish}><Rocket size={15} /> Publish</button>
      </section>

      <div className="actions">
        <button onClick={() => goTo('projects')}><Plus size={18} /><b>{state.en.projects.length} projects</b><span>{state.en.projects.filter(p => p.hidden).length} hidden</span></button>
        {ACTIONS.map(([page, title, hint, Icon]) => (
          <button key={page} onClick={() => goTo(page)}><Icon size={18} /><b>{title}</b><span>{hint}</span></button>
        ))}
      </div>

      <section className="card">
        <h3>To do</h3>
        <ul className="sections">
          {unfinished.slice(0, 5).map(({ project, i, missing }) => (
            <li key={project.id}><b>{project.title}: add {missing.join(', ')}</b><button className="btn" onClick={() => goTo('projects', i)}>Open</button></li>
          ))}
          {arabic > 0 && <li><b>{arabic} Arabic texts to check</b><button className="btn" onClick={() => goTo('arabic')}>Open</button></li>}
          {issues.map(issue => <li key={issue.message}><b>{issue.message}</b><button className="btn" onClick={() => goTo(issue.page)}>Fix</button></li>)}
        </ul>
        {!unfinished.length && !arabic && !issues.length && <p className="ok">Nothing waiting.</p>}
      </section>
    </>
  );
}
