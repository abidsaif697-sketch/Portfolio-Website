import { X } from 'lucide-react';
import { ImageInput } from './fields';
import { describePath, mirrorPath } from './locate';
import { setIn } from '../data/siteModel';

const read = (state, path) => path.reduce((o, k) => o?.[k], state);

/** Small editor for whatever was clicked in the preview. */
export default function InlineEditor({ state, edit, library, selection, onClose }) {
  const { paths, kind } = selection;
  const path = paths[0];
  const en = mirrorPath(path, 'en');
  const ar = mirrorPath(path, 'ar');
  const isImage = kind === 'image';

  const setImage = value => edit(s => paths.flatMap(p => [mirrorPath(p, 'en'), mirrorPath(p, 'ar')])
    .reduce((next, p) => (read(next, p) === undefined ? next : setIn(next, p, value)), s));
  const setText = (target, value) => edit(s => setIn(s, target, value), `inline.${target.join('.')}`);

  return (
    <div className="inline-editor" role="dialog" aria-label="Edit selection" onKeyDown={e => e.key === 'Escape' && onClose()}>
      <header><b>{describePath(state, path)}</b><button className="icon" aria-label="Close" onClick={onClose}><X size={15} /></button></header>
      {isImage ? (
        <ImageInput value={read(state, path)} library={library} label="Replace" onChange={value => { setImage(value); onClose(); }} />
      ) : (<>
        <label>English<textarea autoFocus={path === en} rows={3} value={read(state, en) ?? ''} onChange={e => setText(en, e.target.value)} /></label>
        <label>العربية<textarea dir="rtl" rows={3} value={read(state, ar) ?? ''} onChange={e => setText(ar, e.target.value)} /></label>
        <p className="hint">Changes appear in the preview. Undo with Ctrl+Z.</p>
      </>)}
    </div>
  );
}
