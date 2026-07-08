'use client';

import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useAnimate, type AnimationOptions } from "framer-motion";

interface Props {
  label: string;
  mode?: "forward" | "pingpong";
  reverse?: boolean;
  staggerDuration?: number;
  ease?: AnimationOptions;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  style?: React.CSSProperties;
}

export default function RandomLetterSwap({
  label,
  mode = "pingpong",
  reverse = false,
  staggerDuration = 0.1,
  ease,
  fontFamily = "var(--font-space-grotesk), 'Space Grotesk', sans-serif",
  fontSize = 28,
  color = "#7FA098",
  style,
}: Props) {
  const [scope, animate] = useAnimate();
  const [blocked, setBlocked] = useState(false);

  const transition: AnimationOptions = useMemo(
    () => (ease ?? { type: "spring", duration: 0.8 }) as AnimationOptions,
    [ease]
  );

  const shuffleArray = (arr: number[]): number[] => {
    const a = [...arr];
    a.sort(() => Math.random() - 0.5);
    return a;
  };

  const mergeDelay = (base: AnimationOptions, i: number): AnimationOptions =>
    ({
      ...base,
      delay: i * staggerDuration,
    }) as AnimationOptions;

  const debouncedHoverStartRef = useRef<(() => void) | null>(null);
  const debouncedHoverEndRef = useRef<(() => void) | null>(null);
  const timerRefs = useRef<{
    startTimer: ReturnType<typeof setTimeout> | null;
    startTrailing: boolean;
    endTimer: ReturnType<typeof setTimeout> | null;
    endTrailing: boolean;
  }>({
    startTimer: null,
    startTrailing: false,
    endTimer: null,
    endTrailing: false,
  });

  useEffect(() => {
    const letterIdxs: number[] = [];
    const len = label ? label.length : 0;
    for (let k = 0; k < len; k++) {
      if (label[k] !== " ") letterIdxs.push(k);
    }
    const count = letterIdxs.length;

    const runForward = () => {
      if (blocked || count === 0) return;
      setBlocked(true);
      const order = shuffleArray(letterIdxs);
      for (let i = 0; i < order.length; i++) {
        const idx = order[i];
        const isLast = i === order.length - 1;
        animate(
          `.rls-letter-${idx}`,
          { y: reverse ? "100%" : "-100%" },
          mergeDelay(transition, i)
        ).then(() => {
          animate(`.rls-letter-${idx}`, { y: 0 }, { duration: 0 });
        });
        animate(
          `.rls-letter-secondary-${idx}`,
          { top: "0%" },
          mergeDelay(transition, i)
        ).then(() => {
          animate(
            `.rls-letter-secondary-${idx}`,
            { top: reverse ? "-100%" : "100%" },
            { duration: 0 }
          ).then(() => {
            if (isLast) setBlocked(false);
          });
        });
      }
    };

    const runPingStart = () => {
      if (count === 0) return;
      const order = shuffleArray(letterIdxs);
      for (let i = 0; i < order.length; i++) {
        const idx = order[i];
        animate(
          `.rls-letter-${idx}`,
          { y: reverse ? "100%" : "-100%" },
          mergeDelay(transition, i)
        );
        animate(
          `.rls-letter-secondary-${idx}`,
          { top: "0%" },
          mergeDelay(transition, i)
        );
      }
    };

    const runPingEnd = () => {
      if (count === 0) return;
      const order = shuffleArray(letterIdxs);
      for (let i = 0; i < order.length; i++) {
        const idx = order[i];
        animate(`.rls-letter-${idx}`, { y: 0 }, mergeDelay(transition, i));
        animate(
          `.rls-letter-secondary-${idx}`,
          { top: reverse ? "-100%" : "100%" },
          mergeDelay(transition, i)
        );
      }
    };

    const wait = 100;
    const t = timerRefs.current;

    const startBody = mode === "pingpong" ? runPingStart : runForward;
    const endBody = runPingEnd;

    debouncedHoverStartRef.current = () => {
      if (!t.startTimer) {
        startBody();
        t.startTimer = setTimeout(() => {
          if (t.startTrailing) startBody();
          t.startTrailing = false;
          t.startTimer = null;
        }, wait);
      } else {
        t.startTrailing = true;
      }
    };

    debouncedHoverEndRef.current = () => {
      if (!t.endTimer) {
        endBody();
        t.endTimer = setTimeout(() => {
          if (t.endTrailing) endBody();
          t.endTrailing = false;
          t.endTimer = null;
        }, wait);
      } else {
        t.endTrailing = true;
      }
    };

    return () => {
      if (t.startTimer) clearTimeout(t.startTimer);
      if (t.endTimer) clearTimeout(t.endTimer);
      t.startTimer = null;
      t.endTimer = null;
      t.startTrailing = false;
      t.endTrailing = false;
    };
  }, [mode, reverse, staggerDuration, transition, animate, label, blocked]);

  const letters = label ? label.split("") : [];
  const secondaryRestingTop = reverse ? "-100%" : "100%";

  // Auto-play on mount for loading state
  useEffect(() => {
    const timer = setTimeout(() => {
      debouncedHoverStartRef.current?.();
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  // Loop the animation
  useEffect(() => {
    const interval = setInterval(() => {
      debouncedHoverStartRef.current?.();
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  const srOnlyStyle: React.CSSProperties = {
    position: "absolute",
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: "hidden",
    clip: "rect(0,0,0,0)",
    whiteSpace: "nowrap",
    borderWidth: 0,
  };

  const innerSpanStyle: React.CSSProperties = {
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
    fontFamily,
    fontSize,
    fontWeight: 700,
    letterSpacing: "-0.02em",
    color,
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100%",
        ...style,
      }}
    >
      {letters.length === 0 ? null : (
        <span ref={scope} style={innerSpanStyle}>
          <span style={srOnlyStyle}>{label}</span>
          {letters.map((letter, i) => (
            <span
              key={i}
              aria-hidden
              style={{
                whiteSpace: "pre",
                position: "relative",
                display: "flex",
              }}
            >
              <motion.span
                className={`rls-letter-${i}`}
                style={{
                  position: "relative",
                  top: 0,
                  paddingBottom: "0.5rem",
                }}
              >
                {letter}
              </motion.span>
              <motion.span
                className={`rls-letter-secondary-${i}`}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: secondaryRestingTop,
                }}
              >
                {letter}
              </motion.span>
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
