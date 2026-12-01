import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { useLocale } from '../hooks/useLocale';
import { parseRows } from '../data/siteModel';
import Rich from './Rich';
import './Hero.css';

const MEDIA_DEFAULTS = { type: 'image', src: `${import.meta.env.BASE_URL}hero.jpg`, scale: 1, posX: 50, posY: 25, brightness: 145, contrast: 100, blur: 0, overlayStrength: 28 };

export default function Hero() {
  const content = useLocale();
  const t = content.text;
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const mediaY = useTransform(scrollYProgress, [0, 1], ['0%', '15%']);
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const media = { ...MEDIA_DEFAULTS, ...(content.hero.media || {}) };
  const look = {
    objectPosition: `${media.posX}% ${media.posY}%`,
    transform: `scale(${media.scale})`,
    transformOrigin: `${media.posX}% ${media.posY}%`,
    filter: `brightness(${media.brightness}%) contrast(${media.contrast}%)${media.blur > 0 ? ` blur(${media.blur}px)` : ''}`,
  };
  const darkOnly = media.lightSrc ? 'dark-only' : '';

  return (
    <section ref={ref} className="hero hero-dark">
      <motion.div className="hero-media" style={{ y: mediaY }}>
        <div className="hero-shift">
          {media.type === 'video'
            ? <video className={darkOnly} key={media.src} src={media.src} autoPlay muted loop playsInline preload="metadata" style={look} />
            : media.src && <img className={darkOnly} src={media.src} alt={content.nav.name} fetchPriority="high" style={look} />}
          {media.lightSrc && <img className="light-only" src={media.lightSrc} alt={content.nav.name} style={look} />}
        </div>
      </motion.div>
      <div className="hero-shade" style={{ '--strength': media.overlayStrength / 100 }} />

      <motion.div className="hero-body" style={{ y: textY, opacity }}>
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8 }}>
          <p className="hero-kicker">{t.heroKicker}</p>
          <h1><Rich text={t.heroHeading} mark={{ color: 'var(--accent)' }} /></h1>
          <p className="hero-roles">{t.heroRoles}</p>
          <p className="hero-bio">{content.hero.bio}</p>
          <div className="hero-actions">
            <a className="hero-btn primary" href="#work">{content.hero.ctaPrimary}</a>
            <a className="hero-btn" href="#contact">{t.heroContact}</a>
          </div>
          <ul className="hero-proof">
            {parseRows(t.heroProof, ['value', 'label']).map(({ value, label }) => (
              <li key={`${value}-${label}`}><strong>{value}</strong><span>{label}</span></li>
            ))}
          </ul>
        </motion.div>
      </motion.div>
    </section>
  );
}
