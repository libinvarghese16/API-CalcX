import { useEffect, useRef, useState } from 'react';
import { frameBleed, type Theme } from './reference-sections.ts';

function currentTheme(): Theme {
 return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Follows the app theme (set on <html data-theme>) so embedded reference modules match it. */
export function useDocumentTheme(): Theme {
 const [theme, setTheme] = useState<Theme>(currentTheme);
 useEffect(() => {
  const observer = new MutationObserver(() => setTheme(currentTheme()));
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  return () => observer.disconnect();
 }, []);
 return theme;
}

type Props = {
 /** Builds the module address; called once per module so the frame does not reload on theme changes. */
 buildSrc: (theme: Theme) => string;
 title: string;
 moduleKey: string;
};

/**
 * Hosts a verified reference module (code database, code tables) inside the Reference page.
 * The frame has no border of its own and extends slightly past the page content, so the
 * module's cards line up with the page edge and keep their shadows. The module keeps its
 * own tested search and lookup logic; the app supplies the selection, theme and edge offset.
 */
export function ReferenceModuleFrame({buildSrc, title, moduleKey}: Props) {
 const frame = useRef<HTMLIFrameElement>(null);
 const theme = useDocumentTheme();
 const [src] = useState(() => buildSrc(currentTheme()));
 const [loaded, setLoaded] = useState(false);
 useEffect(() => {
  if (!loaded) return;
  frame.current?.contentWindow?.postMessage({type: 'apicalcx-theme', theme}, window.location.origin);
 }, [theme, loaded]);
 useEffect(() => {
  if (!loaded) return;
  const send = () => {
   const el = frame.current;
   if (!el) return;
   el.contentWindow?.postMessage({type: 'apicalcx-layout', bleed: frameBleed(getComputedStyle(el).marginLeft)}, window.location.origin);
  };
  send();
  window.addEventListener('resize', send);
  return () => window.removeEventListener('resize', send);
 }, [loaded]);
 return <section className="reference-module" aria-busy={!loaded}>
  {!loaded && <p className="reference-module-status" role="status">Loading {title.toLowerCase()}…</p>}
  <iframe key={moduleKey} ref={frame} className="reference-module-frame" title={title} src={src} onLoad={() => setLoaded(true)}/>
 </section>;
}
