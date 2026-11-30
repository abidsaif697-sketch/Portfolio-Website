import { useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Images, Star, Trash2, Upload, X } from 'lucide-react';
import { prepareUpload } from './storage';
import { move } from '../data/siteModel';

const IMAGE_TYPES = 'image/jpeg,image/png,image/webp';

function useUpload(onDone) {
  const [status, setStatus] = useState({ busy: false, progress: '', error: '' });
  const upload = async files => {
    if (!files.length) return;
    const urls = [];
    const failed = [];
    // One bad file must not throw away the rest of the batch.
    for (const [i, file] of files.entries()) {
      setStatus({ busy: true, progress: `${i + 1} of ${files.length}`, error: '' });
      try {
        urls.push(await prepareUpload(file));
      } catch (e) {
        failed.push(`${file.name}: ${e.message}`);
      }
    }
    if (urls.length) onDone(urls);
    const error = failed.length ? `Added ${urls.length}, skipped ${failed.length}. ${failed.slice(0, 5).join(' | ')}` : '';
    setStatus({ busy: false, progress: '', error });
  };
  return [status, upload];
}

function DropZone({ multiple, accept = IMAGE_TYPES, onFiles, onLibrary, status, label }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  return (
    <>
      <div className={`drop${over ? ' over' : ''}`}
        onDragOver={e => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={e => {
          e.preventDefault();
          setOver(false);
          if (!status.busy) onFiles(Array.from(e.dataTransfer.files).slice(0, multiple ? undefined : 1));
        }}>
        <button type="button" className="btn" disabled={status.busy} onClick={() => input.current.click()}>
          <Upload size={14} /> {status.busy ? `Processing ${status.progress}…` : label}
        </button>
        {onLibrary && <button type="button" className="btn ghost" onClick={onLibrary}><Images size={14} /> Library</button>}
        <span>{multiple ? 'select or drop as many as you like' : 'or drop here'}</span>
        <input ref={input} type="file" hidden accept={accept} multiple={multiple}
          onChange={e => { onFiles(Array.from(e.target.files)); e.target.value = ''; }} />
      </div>
      {status.error && <p className="error" role="alert">{status.error}</p>}
    </>
  );
}

function Library({ items, onPick, onClose }) {
  return (
    <div className="modal" role="dialog" aria-label="Media library" onClick={onClose}>
      <div className="modal-box wide" onClick={e => e.stopPropagation()}>
        <header><h3>Media library</h3><button type="button" className="icon" aria-label="Close" onClick={onClose}><X size={16} /></button></header>
        <div className="grid">
          {items.map((src, i) => (
            <button type="button" key={i} className="tile" aria-label={`Use image ${i + 1}`} onClick={() => { onPick(src); onClose(); }}>
              <img src={src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ImageInput({ value, onChange, library, accept, label = 'Upload image' }) {
  const [status, upload] = useUpload(urls => onChange(urls[0]));
  const [picking, setPicking] = useState(false);
  const isVideo = /^data:video|\.(mp4|webm)$/i.test(value || '');
  return (
    <div>
      {value && (
        <div className="preview-img">
          {isVideo ? <video src={value} muted loop autoPlay playsInline /> : <img src={value} alt="" />}
          <button type="button" className="icon danger" aria-label="Remove media" onClick={() => onChange('')}><Trash2 size={14} /></button>
        </div>
      )}
      <DropZone label={label} accept={accept} status={status} onFiles={upload} onLibrary={library && (() => setPicking(true))} />
      {picking && <Library items={library} onPick={onChange} onClose={() => setPicking(false)} />}
    </div>
  );
}

export function GalleryInput({ value = [], onChange, library, cover, onCover }) {
  const [status, upload] = useUpload(urls => onChange([...value, ...urls]));
  const [picking, setPicking] = useState(false);
  const dragged = useRef(null);
  return (
    <div>
      <div className="grid">
        {value.map((src, i) => (
          <figure key={`${i}-${src.slice(-24)}`} className="tile" draggable
            onDragStart={() => { dragged.current = i; }} onDragEnd={() => { dragged.current = null; }}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); if (dragged.current !== null) onChange(move(value, dragged.current, i)); }}>
            <img src={src} alt={`Screen ${i + 1}`} loading="lazy" />
            <figcaption>
              {onCover && (
                <button type="button" className="icon" aria-label={`Use screen ${i + 1} as cover`} title="Use as cover" aria-pressed={cover === src} onClick={() => onCover(src)}>
                  <Star size={12} fill={cover === src ? 'currentColor' : 'none'} />
                </button>
              )}
              <button type="button" className="icon" aria-label="Move earlier" disabled={i === 0} onClick={() => onChange(move(value, i, i - 1))}><ArrowLeft size={12} /></button>
              <button type="button" className="icon danger" aria-label="Remove screen" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 size={12} /></button>
              <button type="button" className="icon" aria-label="Move later" disabled={i === value.length - 1} onClick={() => onChange(move(value, i, i + 1))}><ArrowRight size={12} /></button>
            </figcaption>
          </figure>
        ))}
      </div>
      <DropZone multiple label="Add screens" status={status} onFiles={upload} onLibrary={library && (() => setPicking(true))} />
      {picking && <Library items={library} onPick={src => onChange([...value, src])} onClose={() => setPicking(false)} />}
    </div>
  );
}

function TagsInput({ id, value = [], onChange, dir }) {
  const [text, setText] = useState('');
  const add = () => { if (text.trim()) { onChange([...value, text.trim()]); setText(''); } };
  const dragged = useRef(null);
  return (
    <div dir={dir}>
      <div className="chips">
        {value.map((tag, i) => (
          <span key={`${tag}-${i}`} className="chip-a" draggable
            onDragStart={() => { dragged.current = i; }} onDragEnd={() => { dragged.current = null; }} onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); if (dragged.current !== null) onChange(move(value, dragged.current, i)); }}>{tag}
            <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><X size={11} /></button>
          </span>
        ))}
      </div>
      <input id={id} value={text} placeholder="Type and press Enter" onChange={e => setText(e.target.value)} onBlur={add}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
    </div>
  );
}

function Control({ id, type, value, onChange, dir, library, options }) {
  switch (type) {
    case 'select': return <select id={id} value={value} onChange={e => onChange(e.target.value)}>{options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>;
    case 'textarea': return <textarea id={id} dir={dir} rows={4} value={value ?? ''} onChange={e => onChange(e.target.value)} />;
    case 'toggle': return <input id={id} type="checkbox" checked={!!value} onChange={e => onChange(e.target.checked)} />;
    case 'color': return <div className="row"><input id={id} type="color" value={value || '#c9a96e'} onChange={e => onChange(e.target.value)} /><code>{value}</code></div>;
    case 'rating': return (
      <div className="row">{[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" className="icon" aria-label={`${n} stars`} onClick={() => onChange(n)}><Star size={16} fill={n <= value ? 'currentColor' : 'none'} /></button>
      ))}</div>
    );
    case 'tags': return <TagsInput id={id} dir={dir} value={value} onChange={onChange} />;
    case 'image': return <ImageInput value={value} onChange={onChange} library={library} />;
    case 'gallery': return <GalleryInput value={value} onChange={onChange} library={library} />;
    default: return <input id={id} dir={dir} type={type} value={value ?? ''} onChange={e => onChange(e.target.value)} />;
  }
}

/** One labelled row. Translatable fields show English and Arabic side by side. */
export function Field({ field, en, ar, onChange, library }) {
  const id = useId();
  const translatable = !field.shared;
  return (
    <div className="field">
      <label htmlFor={`${id}-en`}>{field.label}{field.shared && <small>both languages</small>}</label>
      <div className={translatable ? 'pair' : ''}>
        <Control id={`${id}-en`} type={field.type} options={field.options} value={en} library={library} onChange={v => onChange('en', v)} />
        {translatable && <Control id={`${id}-ar`} type={field.type} value={ar} dir="rtl" onChange={v => onChange('ar', v)} />}
      </div>
    </div>
  );
}

export function Slider({ label, value, min, max, step = 1, unit = '', onChange }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}<small>{value}{unit}</small></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} />
    </div>
  );
}
