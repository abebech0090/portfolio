import { useEffect, useState } from 'react';
import { ArrowDown, ArrowDownRight, ArrowUpRight, Code2, Download, MapPin, Sparkles } from 'lucide-react';
import { getAssetUrl } from '../services/api.js';
import profilePhoto from '../assets/abebech-profile.jpg';

export default function HeroSection({ t, photoUrl, cvUrl }) {
  const [displayedPhrase, setDisplayedPhrase] = useState('');
  const [portraitSrc, setPortraitSrc] = useState(profilePhoto);

  useEffect(() => {
    setPortraitSrc(photoUrl ? getAssetUrl(photoUrl) : profilePhoto);
  }, [photoUrl]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayedPhrase(t.hero.phrases[0]);
      return undefined;
    }

    let phraseIndex = 0;
    let characterIndex = 0;
    let deleting = false;
    let timer;
    const typeNextCharacter = () => {
      const characters = Array.from(t.hero.phrases[phraseIndex]);
      let delay = deleting ? 42 : 86;

      if (!deleting && characterIndex === characters.length) {
        deleting = true;
        delay = 1200;
      } else if (deleting && characterIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % t.hero.phrases.length;
        delay = 220;
      } else if (deleting) {
        characterIndex -= 1;
        setDisplayedPhrase(characters.slice(0, characterIndex).join(''));
      } else {
        characterIndex += 1;
        setDisplayedPhrase(characters.slice(0, characterIndex).join(''));
      }

      timer = window.setTimeout(typeNextCharacter, delay);
    };

    setDisplayedPhrase('');
    timer = window.setTimeout(typeNextCharacter, 450);
    return () => window.clearTimeout(timer);
  }, [t.hero.phrases]);

  return (
    <section className="hero section-wrap" id="home">
      <div className="hero-glow hero-glow--one" />
      <div className="hero-glow hero-glow--two" />
      <div className="container hero-layout">
        <div className="hero-copy">
          <div className="availability"><span className="availability-dot" />{t.hero.availability}</div>
          <p className="hero-eyebrow">{t.hero.eyebrow}</p>
          <h1>{t.hero.title}<span className="hero-period">.</span></h1>
          <p className="hero-role">{t.hero.role}</p>
          <p className="hero-statement">
            <span className="hero-statement-prefix">{t.hero.description}</span>
            <span className="typing-phrase">{displayedPhrase}<span className="typing-cursor">|</span></span>
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#projects">{t.hero.viewProjects}<ArrowUpRight size={17} /></a>
            <a className="button button-secondary" href="#contact">{t.hero.contact}<ArrowDownRight size={17} /></a>
            {cvUrl
              ? <a className="button button-secondary" href={getAssetUrl(cvUrl)} download><Download size={16} />{t.hero.download}</a>
              : <button className="button button-disabled" type="button" disabled title={t.hero.cvUnavailable} aria-label={t.hero.cvUnavailable}><Download size={16} />{t.hero.download}</button>}
          </div>
          <div className="hero-location"><MapPin size={15} />{t.about.location}</div>
        </div>
        <div className="hero-visual" aria-label={t.hero.portraitPhotoAlt}>
          <div className="visual-orbit orbit-outer" />
          <div className="visual-orbit orbit-inner" />
          <div className="portrait-card">
            <div className="portrait-window"><span /><span /><span /></div>
            <div className="portrait-art">
              <img className="portrait-photo" src={portraitSrc} alt={t.hero.portraitPhotoAlt} onError={() => setPortraitSrc(profilePhoto)} />
              <div className="portrait-code"><Code2 size={21} /><span>{t.hero.portraitNote}</span></div>
            </div>
            <div className="portrait-caption"><span className="caption-line" />{t.hero.role}</div>
          </div>
          <div className="float-chip float-chip--top"><Sparkles size={16} /><span>{t.hero.creative}</span></div>
          <div className="float-chip float-chip--bottom"><span className="chip-number">✳</span><span>{t.hero.curious}</span></div>
        </div>
      </div>
      <a className="scroll-cue" href="#about"><span>{t.hero.scroll}</span><ArrowDown size={15} /></a>
    </section>
  );
}
