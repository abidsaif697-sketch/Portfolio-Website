// Undo/redo. Edits with the same key within a second collapse into one step.
const LIMIT = 100;

export const initHistory = present => ({ past: [], present, future: [], key: null, at: 0, changed: false });

export function historyReducer(h, action) {
  switch (action.type) {
    case 'load':
      return initHistory(action.state);
    case 'edit': {
      const present = action.change(h.present);
      if (present === h.present) return h;
      const merged = action.key && action.key === h.key && action.at - h.at < 1000;
      const past = merged ? h.past : [...h.past, h.present].slice(-LIMIT);
      return { past, present, future: [], key: action.key, at: action.at, changed: true };
    }
    case 'undo':
      if (!h.past.length) return h;
      return { past: h.past.slice(0, -1), present: h.past.at(-1), future: [h.present, ...h.future], key: null, at: 0, changed: true };
    case 'redo':
      if (!h.future.length) return h;
      return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), key: null, at: 0, changed: true };
    default:
      return h;
  }
}
