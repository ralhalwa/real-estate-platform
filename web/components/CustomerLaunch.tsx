'use client';

import {useEffect, useRef, useState} from 'react';

export default function CustomerLaunch({active, ready, label}:{active:boolean; ready:boolean; label:string}) {
  const logo = useRef<HTMLImageElement>(null);
  const curtain = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<'hold'|'waiting'|'done'>('hold');

  useEffect(() => {
    if (phase === 'done') return;
    if (!active) { setPhase('done'); return; }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => setPhase('done');
    if (motion.matches || !Element.prototype.animate) {
      if (ready) finish();
      return;
    }
    if (phase === 'hold') {
      const timer = window.setTimeout(() => setPhase('waiting'), 1650);
      return () => window.clearTimeout(timer);
    }
    if (!ready) return;

    // Give the first screen a paint before measuring the localized header.
    let frame = 0;
    const settle = window.setTimeout(() => {
      frame = requestAnimationFrame(reveal);
    }, 120);
    const animations: Animation[] = [];
    function reveal() {
      const image = logo.current;
      const background = curtain.current;
      if (!image || !background) return finish();
      const target = document.querySelector('.customer-app-header .makan-logo')?.getBoundingClientRect();
      const start = image.getBoundingClientRect();
      const dock = target && target.width && target.height && start.width && start.height;
      const duration = dock ? 850 : 500;
      if (target && dock) {
        const x = target.left + target.width / 2 - (start.left + start.width / 2);
        const y = target.top + target.height / 2 - (start.top + start.height / 2);
        const scale = Math.min(target.width / start.width, target.height / start.height);
        animations.push(image.animate([
          {transform:'translate3d(0,0,0) scale(1)'},
          {transform:`translate3d(${x}px,${y}px,0) scale(${scale})`}
        ], {duration, easing:'cubic-bezier(.65,0,.18,1)', fill:'forwards'}));
      } else {
        animations.push(image.animate([{opacity:1},{opacity:0}], {duration, fill:'forwards'}));
      }
      const fade = background.animate([
        {opacity:1, offset:0}, {opacity:1, offset:dock ? .28 : 0}, {opacity:0}
      ], {duration, easing:'ease-in-out', fill:'forwards'});
      animations.push(fade);
      fade.onfinish = finish;
    }
    window.addEventListener('orientationchange', finish);
    motion.addEventListener('change', finish);
    return () => {
      window.clearTimeout(settle);
      cancelAnimationFrame(frame);
      animations.forEach(animation => animation.cancel());
      window.removeEventListener('orientationchange', finish);
      motion.removeEventListener('change', finish);
    };
  }, [active, phase, ready]);

  if (!active || (phase === 'done' && ready)) return null;
  return <div className="customer-launch" role="status" aria-label={label}>
    <span ref={curtain} aria-hidden="true"/>
    <img ref={logo} src="/makan-logo.svg" alt="MAKAN Property Solutions" width="218" height="86" fetchPriority="high"/>
  </div>;
}
