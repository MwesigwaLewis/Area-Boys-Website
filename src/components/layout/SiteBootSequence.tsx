'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import styles from './SiteBootSequence.module.css';

const SIGNAL_BARS = [9, 15, 21, 13, 18, 8, 17, 11, 20, 14, 8];

export function SiteBootSequence({
  siteName,
}: {
  siteName: string;
}) {
  const logoRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    const hasBooted = document.cookie
      .split(';')
      .some((cookie) => cookie.trim() === 'area-boys-booted=1');
    if (!hasBooted) setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const root = document.documentElement;
    root.classList.add('site-booting');
    let animation: Animation | undefined;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `area-boys-booted=1; Path=/; Max-Age=315360000; SameSite=Lax${secure}`;
      root.classList.remove('site-booting');
      setVisible(false);
    };

    const startTransfer = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish();
        return;
      }

      const logo = logoRef.current;
      const target = document.querySelector<HTMLElement>('[data-site-boot-target]');
      if (!logo || !target) {
        finish();
        return;
      }

      const start = logo.getBoundingClientRect();
      const end = target.getBoundingClientRect();
      Object.assign(logo.style, {
        left: `${start.left}px`,
        top: `${start.top}px`,
        width: `${start.width}px`,
        height: `${start.height}px`,
        transform: 'none',
      });
      setTransferring(true);
      animation = logo.animate(
        [
          { left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px` },
          { left: `${end.left}px`, top: `${end.top}px`, width: `${end.width}px`, height: `${end.height}px` },
        ],
        { duration: 1000, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', fill: 'forwards' }
      );
      animation.onfinish = finish;
    };

    const timer = window.setTimeout(startTransfer, 2000);
    return () => {
      window.clearTimeout(timer);
      animation?.cancel();
      root.classList.remove('site-booting');
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`${styles.sequence} ${transferring ? styles.transferring : ''}`}
      role="status"
      aria-label={`${siteName} is starting`}
    >
      <div className={styles.backdrop} />
      <div className={styles.content} aria-hidden="true">
        <p className={styles.eyebrow}>{siteName} / SIGNAL ONLINE</p>
        <div className={styles.signalBars}>
          {SIGNAL_BARS.map((height, index) => (
            <span key={index} className={styles.signalBar} style={{ height }} />
          ))}
        </div>
        <p className={styles.status}>TUNING THE FREQUENCY</p>
      </div>
      <div className={styles.logo} ref={logoRef}>
        <Image
          src="/logo.png"
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="(max-width: 640px) 86vw, 420px"
          className={styles.logoImage}
        />
      </div>
    </div>
  );
}
