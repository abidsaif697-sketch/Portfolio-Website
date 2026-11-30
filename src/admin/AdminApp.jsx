import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { Briefcase, ExternalLink, Activity, Command, Eye, FolderOpen, Replace, Image, Layers, LogOut, Mail, MessageSquare, Palette, Redo2, Rocket, Search, Settings, Type, Undo2, User, Wrench } from 'lucide-react';
import { BASE, PUBLISHED_STATE, hydrate } from '../data/siteState';
import { mapStrings, validateState } from '../data/siteModel';
import { clearDraft, loadDraft, saveDraft } from './storage';
import { historyReducer, initHistory } from './history';
import { DesignEditor, FormEditor, HeroMediaEditor, ListEditor, SeoEditor } from './Editors';
import Preview from './Preview';
import { BackupCard, HistoryCard, PublishDialog } from './Publish';
import MediaPage from './MediaPage';
import ProjectsPage from './ProjectsPage';
import HealthPage from './HealthPage';
import StyleBuilder from './StyleBuilder';
import { FindReplace, Palette as CommandPalette } from './Commands';
import StyleGallery from './StyleGallery';
import { signOut } from './auth';
import './admin.css';

const PAGES = [
  ['profile', 'Profile', User], ['hero', 'Hero', Image], ['projects', 'Projects', Layers], ['experience', 'Experience', Briefcase],
  ['services', 'Services', Wrench], ['reviews', 'Reviews', MessageSquare], ['contact', 'Contact', Mail], ['text', 'Page text', Type],
  ['media', 'Media', FolderOpen], ['design', 'Design', Palette],
  ['seo', 'SEO', Search], ['health', 'Health', Activity], ['settings', 'History', Settings],
];

// Which part of the site the preview scrolls to for each page.
const SECTION_OF = {
  profile: 'top', hero: 'top', projects: 'work', experience: 'experience', services: 'services', reviews: 'testimonials', contact: 'contact',
};

export default function AdminApp() {
  const [history, dispatch] = useReducer(historyReducer, PUBLISHED_STATE, initHistory);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState('');
  const [page, setPage] = useState('profile');
  const [showPreview, setShowPreview] = useState(() => window.innerWidth > 1300);
  const [publishing, setPublishing] = useState(false);
  const [dialog, setDialog] = useState('');
  const [target, setTarget] = useState({ index: null, jump: 0 });
  const state = history.present;

  const edit = useCallback((change, key) => dispatch({ type: 'edit', change, key, at: Date.now() }), []);

  useEffect(() => {
    document.title = 'Portfolio Admin';
    document.documentElement.dir = 'ltr';
    loadDraft()
      .then(draft => {
        if (draft && !validateState(draft).length) {
          dispatch({ type: 'load', state: hydrate(draft) });
          setSaved('Draft restored');
        }
      })
      .catch(() => setSaved('Draft storage is unavailable in this browser'))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready || !history.changed) return undefined;
    const t = setTimeout(() => {
      saveDraft(state).then(() => setSaved('Draft saved')).catch(() => setSaved('Draft NOT saved: storage is full'));
    }, 400);
    return () => clearTimeout(t);
  }, [state, ready, history.changed]);

  const goTo = useCallback((key, index = null) => {
    setPage(key);
    setTarget(t => ({ index, jump: t.jump + 1 }));
  }, []);

  useEffect(() => {
    const onKey = e => {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.code === 'KeyP') { e.preventDefault(); setShowPreview(v => !v); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          const step = e.key === 'ArrowUp' ? -1 : 1;
          setPage(current => PAGES[(PAGES.findIndex(p => p[0] === current) + step + PAGES.length) % PAGES.length][0]);
        }
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'k') { e.preventDefault(); setDialog('palette'); return; }
      if (key === 'f' && e.shiftKey) { e.preventDefault(); setDialog('find'); return; }
      if (key === 'z') { e.preventDefault(); dispatch({ type: e.shiftKey ? 'redo' : 'undo' }); }
      else if (key === 'y') { e.preventDefault(); dispatch({ type: 'redo' }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const library = useMemo(() => {
    const found = new Set();
    mapStrings(state, s => { if (/^data:image|\.(jpe?g|png|webp)$/i.test(s)) found.add(s); return s; });
    return [...found];
  }, [state]);

  const discard = async () => {
    if (!window.confirm('Discard your draft and go back to the published site? This cannot be undone.')) return;
    await clearDraft();
    dispatch({ type: 'load', state: PUBLISHED_STATE });
    setSaved('Draft discarded');
  };

  if (!ready) return <div className="adm loading">Loading…</div>;

  // Logging out returns to the public site, where the Login button is.
  const logout = () => { signOut(); window.location.hash = ''; };
  const props = { state, edit, library };
  const title = PAGES.find(p => p[0] === page)[1];

  return (
    <div className="adm">
      <nav aria-label="Admin sections">
        <strong>Studio</strong>
        {PAGES.map(([key, label, Icon]) => (
          <button key={key} className={page === key ? 'on' : ''} aria-label={label} aria-current={page === key ? 'page' : undefined} onClick={() => goTo(key)}>
            <Icon size={16} /><span>{label}</span>
          </button>
        ))}
        <button aria-label="Log out" onClick={logout}><LogOut size={16} /><span>Log out</span></button>
        <a href={BASE} aria-label="View site"><ExternalLink size={16} /><span>View site</span></a>
      </nav>

      <div className="work">
        <header className="top">
          <h1>{title}</h1>
          <span className="hint" role="status">{saved}</span>
          <button className="icon" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!history.past.length} onClick={() => dispatch({ type: 'undo' })}><Undo2 size={16} /></button>
          <button className="icon" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!history.future.length} onClick={() => dispatch({ type: 'redo' })}><Redo2 size={16} /></button>
          <button className="icon" aria-label="Command palette" title="Command palette (Ctrl+K)" onClick={() => setDialog('palette')}><Command size={16} /></button>
          <button className="icon" aria-label="Find and replace" title="Find and replace (Ctrl+Shift+F)" onClick={() => setDialog('find')}><Replace size={16} /></button>
          <button className={`btn${showPreview ? ' on' : ''}`} aria-pressed={showPreview} onClick={() => setShowPreview(v => !v)}><Eye size={14} /> Preview</button>
          <button className="btn" onClick={logout}><LogOut size={14} /> Log out</button>
          <button className="btn primary" onClick={() => setPublishing(true)}><Rocket size={14} /> Publish</button>
        </header>

        <div className={`panes${showPreview ? ' with-preview' : ''}`}>
          <main>
            {['profile', 'hero', 'contact', 'text'].includes(page) && <FormEditor key={page} name={page} {...props} />}
            {page === 'hero' && <HeroMediaEditor {...props} />}
            {page === 'projects' && <ProjectsPage key={target.jump} start={target.index} {...props} />}
            {['experience', 'services', 'reviews'].includes(page) && <ListEditor key={`${page}-${target.jump}`} name={page} start={target.index} {...props} />}
            {page === 'media' && <MediaPage {...props} />}
            {page === 'design' && (<>
              <StyleGallery {...props} />
              <StyleBuilder {...props} />
              <DesignEditor {...props} />
            </>)}
            {page === 'health' && <HealthPage state={state} goTo={goTo} />}
            {page === 'seo' && <SeoEditor {...props} />}
            {page === 'settings' && (<>
              <HistoryCard edit={edit} />
              <BackupCard state={state} edit={edit} onDiscard={discard} />
            </>)}
          </main>
          {showPreview && <Preview state={state} section={SECTION_OF[page]} />}
        </div>
      </div>

      {dialog === 'palette' && (
        <CommandPalette state={state} pages={PAGES} goTo={goTo} onClose={() => setDialog('')} actions={[
          { label: 'Undo', run: () => dispatch({ type: 'undo' }) }, { label: 'Redo', run: () => dispatch({ type: 'redo' }) },
          { label: 'Publish', run: () => setPublishing(true) }, { label: 'Show or hide preview', run: () => setShowPreview(v => !v) },
          { label: 'Find and replace', run: () => setDialog('find') },
        ]} />
      )}
      {dialog === 'find' && <FindReplace state={state} edit={edit} goTo={goTo} onClose={() => setDialog('')} />}
      {publishing && <PublishDialog state={state} onPublished={() => setSaved('Published')} onClose={() => setPublishing(false)} />}
    </div>
  );
}
