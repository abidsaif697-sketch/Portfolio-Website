import { Fragment } from 'react';
import { parseRich } from '../data/siteModel';

const ARABIC = /[؀-ۿ]/;
const SHADOW = ['-1px -1px', '1px -1px', '-1px 1px', '1px 1px'].map(offset => `${offset} 0 var(--text-light)`).join(', ');

/** A text stroke cuts through joined Arabic letters, so Arabic outlines use shadows instead. */
function styleFor(part, mark, outlineFill) {
  if (!mark?.WebkitTextStroke || !ARABIC.test(part)) return mark;
  return { color: outlineFill, textShadow: SHADOW };
}

/** Renders "line\n*highlight*" text without ever injecting HTML. */
export default function Rich({ text, mark, as: Mark = 'span', outlineFill = 'var(--bg-dark)' }) {
  return parseRich(text).map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line.map((part, j) => (part.marked
        ? <Mark key={j} style={styleFor(part.text, mark, outlineFill)}>{part.text}</Mark>
        : <Fragment key={j}>{part.text}</Fragment>))}
    </Fragment>
  ));
}
