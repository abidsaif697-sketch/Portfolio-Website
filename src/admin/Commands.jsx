import { useState } from 'react';
import { X } from 'lucide-react';
import { findText, replaceText } from './search';
import { LISTS } from './schema';
import { getList } from './listOps';

const SHORTCUTS = [
  ['Ctrl+K', 'Command palette'], ['Ctrl+Shift+F', 'Find and replace'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo'],
  ['Alt+P', 'Show or hide preview'], ['Alt+↑ / Alt+↓', 'Previous or next page'],
];

/** Type to jump to a page, a project, a role, a service or a review, or to run an action. */
export function Palette({ state, pages, actions, goTo, onClose }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const commands = [
    ...pages.map(([key, label]) => ({ label: `Go to ${label}`, run: () => goTo(key) })),
    ...actions,
    ...Object.entries(LISTS).flatMap(([name, config]) => getList(state, name, 'en')
      .map((item, index) => ({ label: `${config.title}: ${config.label(item)}`, run: () => goTo(name, index) }))),
  ];
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = commands.filter(c => words.every(w => c.label.toLowerCase().includes(w))).slice(0, 40);
  const index = Math.min(active, shown.length - 1);
  const run = command => { onClose(); command?.run(); };

  const onKeyDown = e => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(shown.length - 1, index + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, index - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(shown[index]); }
  };

  return (
    <div className="modal top-modal" role="dialog" aria-label="Command palette" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <input autoFocus aria-label="Command" placeholder="Type a page, project or action…" value={query}
          onChange={e => { setQuery(e.target.value); setActive(0); }} onKeyDown={onKeyDown} />
        <ul className="commands" role="listbox">
          {shown.map((command, i) => (
            <li key={`${command.label}-${i}`}>
              <button role="option" aria-selected={i === index} className={i === index ? 'on' : ''} onClick={() => run(command)}>{command.label}</button>
            </li>
          ))}
        </ul>
        {!shown.length && <p className="hint">Nothing matches.</p>}
        <p className="hint">{SHORTCUTS.map(([keys, what]) => `${keys}: ${what}`).join(' · ')}</p>
      </div>
    </div>
  );
}

export function FindReplace({ state, edit, goTo, onClose }) {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [done, setDone] = useState('');
  const results = findText(state, query, matchCase);

  const replaceAll = () => {
    edit(s => replaceText(s, query, replacement, matchCase));
    setDone(`Replaced in ${results.length} fields. Undo with Ctrl+Z.`);
  };

  return (
    <div className="modal" role="dialog" aria-label="Find and replace" onKeyDown={e => e.key === 'Escape' && onClose()}>
      <div className="modal-box wide">
        <header><h3>Find and replace</h3><button className="icon" aria-label="Close" onClick={onClose}><X size={16} /></button></header>
        <input autoFocus aria-label="Find" placeholder="Find" value={query} onChange={e => { setQuery(e.target.value); setDone(''); }} />
        <input aria-label="Replace with" placeholder="Replace with" value={replacement} onChange={e => setReplacement(e.target.value)} />
        <label className="row hint"><input type="checkbox" checked={matchCase} onChange={e => setMatchCase(e.target.checked)} /> Match case</label>
        <button className="btn primary" disabled={!results.length} onClick={replaceAll}>Replace all ({results.length} fields)</button>
        {done && <p className="ok" role="status">{done}</p>}
        <ul className="sections results">
          {results.slice(0, 60).map(r => (
            <li key={r.where}>
              <b><small className="hint">{r.where}</small><br />{r.text.slice(0, 120)}</b>
              <button className="btn" onClick={() => { goTo(r.page); onClose(); }}>Open</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
