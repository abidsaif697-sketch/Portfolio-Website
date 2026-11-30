import { useEffect, useState } from 'react';
import { AdminContext } from './AdminContextCore';
import { PUBLISHED_STATE } from '../data/siteState';
import { MotionConfig } from 'framer-motion';
import { FONT_NAME, themeCss } from '../data/siteModel';
import { fontsUrl } from '../data/styleGuides';
import { useLanguage } from '../hooks/useLanguage';

const isPreview = () => window.parent !== window && new URLSearchParams(window.location.search).has('preview');

/** Provides the published site; inside the admin preview frame it follows the draft instead. */
export function AdminProvider({ children }) {
  const [state, setState] = useState(PUBLISHED_STATE);
  const { setLang } = useLanguage();

  useEffect(() => {
    if (!isPreview()) return undefined;
    const onMessage = e => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type === 'preview-scroll') {
        const target = e.data.section === 'top' ? document.body : document.getElementById(e.data.section);
        if (!target) return;
        const top = e.data.section === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY;
        if (window.__lenis) window.__lenis.scrollTo(top, { immediate: true, force: true });
        else window.scrollTo(0, top);
        return;
      }
      if (e.data?.type !== 'preview-state') return;
      setState(e.data.state);
      setLang(e.data.lang);
      document.documentElement.classList.toggle('light', e.data.light);
    };
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'preview-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [setLang]);

  // The built-in fonts already come from index.css.
  const fonts = [...new Set([state.theme.displayFont, state.theme.bodyFont])]
    .filter(f => FONT_NAME.test(f) && !['Poppins', 'Inter', 'Cormorant Garamond', 'Cairo'].includes(f));

  return (
    <AdminContext.Provider value={{ ...state, content: state.en, arContent: state.ar }}>
      {fonts.length > 0 && <link rel="stylesheet" href={fontsUrl(fonts)} />}
      <style>{themeCss(state.theme)}</style>
      <MotionConfig reducedMotion={state.theme.motion === 'reduced' ? 'always' : 'user'}>{children}</MotionConfig>
    </AdminContext.Provider>
  );
}
