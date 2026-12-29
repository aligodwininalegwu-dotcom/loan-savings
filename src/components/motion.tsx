"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

/** Number that counts up when it scrolls into view. */
export function CountUp({ value, prefix = "", decimals = 0, className }: { value: number; prefix?: string; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(mv, (v) => prefix + v.toLocaleString("en-NG", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  useEffect(() => {
    if (inView && !reduce) {
      const c = animate(mv, value, { duration: 1.6, ease: [0.22, 1, 0.36, 1] });
      return () => c.stop();
    }
  }, [inView, value, mv, reduce]);
  return <motion.span ref={ref} className={className}>{text}</motion.span>;
}

/** Circular progress toward a goal. The stroke draws itself in. */
export function GoalRing({ value, goal, size = 200, label, sub }: { value: number; goal: number; size?: number; label?: React.ReactNode; sub?: string }) {
  const pct = Math.max(0, Math.min(1, value / goal));
  const r = 52;
  const reduce = useReducedMotion();
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a67c2e" />
            
            <stop offset="1" stopColor="#d9b86a" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e7ef" strokeWidth="10" />
        <circle cx="60" cy="60" r={44} fill="none" stroke="#a67c2e" strokeOpacity="0.45" strokeWidth="3" strokeDasharray="0.8 3.8" />
        <motion.circle
          cx="60" cy="60" r={r} fill="none" stroke="url(#ring)" strokeWidth="10" strokeLinecap="round"
          initial={{ pathLength: reduce ? pct : 0 }}
          animate={{ pathLength: pct }}
          transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
          style={{ filter: "drop-shadow(0 0 6px rgba(166,124,46,0.25))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {label}
        {sub && <span className="mt-0.5 text-xs text-slate-500">{sub}</span>}
      </div>
    </div>
  );
}

/** Gentle floating card for hero decoration. */
export function Float({ children, delay = 0, y = 10, className }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      animate={reduce ? undefined : { y: [0, -y, 0] }}
      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay }}
    >
      {children}
    </motion.div>
  );
}

/** Fade + rise when scrolled into view (use sparingly). */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
