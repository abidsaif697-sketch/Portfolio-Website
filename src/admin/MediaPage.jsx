import { useEffect, useRef, useState } from 'react';
import { Crop, RotateCw, Trash2, X } from 'lucide-react';
import { Slider } from './fields';
import { cropRect, isVideo, mediaUsage, replaceMedia } from './media';

const ASPECTS = [['Original', 0], ['16:9', 16 / 9], ['4:3', 4 / 3], ['1:1', 1], ['4:5', 4 / 5], ['9:16', 9 / 16]];
const DEFAULTS = { turn: 0, aspect: 0, x: 50, y: 50, maxWidth: 1920, quality: 84 };

function render(canvas, image, o) {
  const sideways = o.turn % 180 !== 0;
  const turned = document.createElement('canvas');
  turned.width = sideways ? image.naturalHeight : image.naturalWidth;
  turned.height = sideways ? image.naturalWidth : image.naturalHeight;
  const t = turned.getContext('2d');
  t.translate(turned.width / 2, turned.height / 2);
  t.rotate((o.turn * Math.PI) / 180);
  t.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

  const { sx, sy, sw, sh } = cropRect(turned.width, turned.height, o.aspect, o.x, o.y);
  const scale = Math.min(1, o.maxWidth / sw);
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  canvas.getContext('2d').drawImage(turned, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
}

function ImageEditor({ src, onApply, onClose }) {
  const canvas = useRef(null);
  const [image, setImage] = useState(null);
  const [options, setOptions] = useState(DEFAULTS);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const set = patch => setOptions(o => ({ ...o, ...patch }));

  useEffect(() => {
    const img = new window.Image();
    img.onload = () => setImage(img);
    img.onerror = () => setError('This image could not be loaded.');
    img.src = src;
  }, [src]);

  useEffect(() => {
    if (!image) return undefined;
    const timer = setTimeout(() => {
      render(canvas.current, image, options);
      canvas.current.toBlob(blob => {
        if (blob) setInfo(`${canvas.current.width} × ${canvas.current.height} · ${Math.round(blob.size / 1024)} KB`);
      }, 'image/webp', options.quality / 100);
    }, 120);
    return () => clearTimeout(timer);
  }, [image, options]);

  const apply = () => {
    render(canvas.current, image, options);
    const url = canvas.current.toDataURL('image/webp', options.quality / 100);
    if (!url.startsWith('data:image/webp')) { setError('This browser cannot create WebP images.'); return; }
    onApply(url);
  };

  return (
    <div className="modal" role="dialog" aria-label="Edit image">
      <div className="modal-box wide">
        <header><h3>Edit image</h3><button className="icon" aria-label="Close" onClick={onClose}><X size={16} /></button></header>
        <canvas ref={canvas} className="edit-canvas" />
        <p className="hint">{info}</p>
        <div className="row">
          <button className="btn" onClick={() => set({ turn: (options.turn + 90) % 360 })}><RotateCw size={14} /> Rotate</button>
          {ASPECTS.map(([label, aspect]) => (
            <button key={label} className={`btn${options.aspect === aspect ? ' on' : ''}`} onClick={() => set({ aspect })}>{label}</button>
          ))}
        </div>
        {!!options.aspect && (<>
          <Slider label="Crop left ↔ right" min={0} max={100} unit="%" value={options.x} onChange={x => set({ x })} />
          <Slider label="Crop top ↕ bottom" min={0} max={100} unit="%" value={options.y} onChange={y => set({ y })} />
        </>)}
        <Slider label="Maximum width" min={400} max={2560} step={80} unit="px" value={options.maxWidth} onChange={maxWidth => set({ maxWidth })} />
        <Slider label="Quality" min={40} max={95} unit="%" value={options.quality} onChange={quality => set({ quality })} />
        {error && <p className="error" role="alert">{error}</p>}
        <p className="hint">Replaces this image everywhere it is used. Undo with Ctrl+Z.</p>
        <button className="btn primary" disabled={!image} onClick={apply}>Apply</button>
      </div>
    </div>
  );
}

export default function MediaPage({ state, edit }) {
  const [selected, setSelected] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState('');
  const items = [...mediaUsage(state)]
    .filter(([, places]) => places.join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const chosen = items.filter(([src]) => selected.has(src)).map(([src]) => src);

  const toggle = src => setSelected(current => {
    const next = new Set(current);
    if (!next.delete(src)) next.add(src);
    return next;
  });
  const swap = changes => edit(s => ({ ...s, en: replaceMedia(s.en, changes), ar: replaceMedia(s.ar, changes) }));
  const removeChosen = () => {
    if (!window.confirm(`Remove ${chosen.length} item(s) from every place that uses them? You can undo with Ctrl+Z.`)) return;
    swap(new Map(chosen.map(src => [src, ''])));
    setSelected(new Set());
  };

  return (
    <section className="card">
      <div className="row">
        <input className="grow" aria-label="Search media by where it is used" placeholder="Search by project name" value={query} onChange={e => setQuery(e.target.value)} />
        <button className="btn" onClick={() => setSelected(new Set(items.map(([src]) => src)))}>Select all</button>
        <button className="btn ghost" disabled={!selected.size} onClick={() => setSelected(new Set())}>Clear</button>
        <button className="btn" disabled={!chosen.length} onClick={removeChosen}><Trash2 size={14} /> Remove {chosen.length || ''}</button>
      </div>
      <p className="hint">{items.length} files in use. Removing takes a file off the site; it stays in your repository.</p>
      <div className="media-grid">
        {items.map(([src, places]) => (
          <figure key={src} className={`tile${selected.has(src) ? ' on' : ''}`}>
            <label>
              <input type="checkbox" checked={selected.has(src)} onChange={() => toggle(src)} aria-label={`Select ${places[0]}`} />
              {isVideo(src) ? <video src={src} muted /> : <img src={src} alt="" loading="lazy" />}
            </label>
            <figcaption>
              <span title={places.join('\n')}>{places[0]}{places.length > 1 ? ` +${places.length - 1}` : ''}</span>
              {!isVideo(src) && <button className="icon" aria-label={`Edit ${places[0]}`} onClick={() => setEditing(src)}><Crop size={13} /></button>}
            </figcaption>
          </figure>
        ))}
      </div>
      {editing && <ImageEditor src={editing} onClose={() => setEditing(null)} onApply={url => { swap(new Map([[editing, url]])); setEditing(null); }} />}
    </section>
  );
}
