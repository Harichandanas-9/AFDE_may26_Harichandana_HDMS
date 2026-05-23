import { useState, useEffect, useRef } from 'react';

export default function AnimatedCounter({ value, duration = 1200, decimals = 0, suffix = '' }) {
  const [display, setDisplay] = useState(0);
  const startTime = useRef(null);
  const startValue = useRef(0);
  const raf = useRef(null);

  useEffect(() => {
    if (value === null || value === undefined) return;
    const target = Number(value);
    startValue.current = display;
    startTime.current = null;

    const animate = (timestamp) => {
      if (!startTime.current) startTime.current = timestamp;
      const elapsed = timestamp - startTime.current;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue.current + (target - startValue.current) * eased;
      setDisplay(current);
      if (progress < 1) {
        raf.current = requestAnimationFrame(animate);
      } else {
        setDisplay(target);
      }
    };

    raf.current = requestAnimationFrame(animate);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [value]);

  const formatted = decimals > 0
    ? Number(display).toFixed(decimals)
    : Math.round(display).toLocaleString();

  return <span>{formatted}{suffix}</span>;
}
