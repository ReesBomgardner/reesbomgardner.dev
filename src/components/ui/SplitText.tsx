"use client";

import {
  type CSSProperties,
  Fragment,
  type HTMLAttributes,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

interface SplitTextProps extends HTMLAttributes<HTMLElement> {
  as?: "h1" | "h2" | "h3" | "p";
  text: string;
  delay?: number;
  [data: `data-${string}`]: string | boolean | undefined;
}

interface Word {
  key: string;
  text: string;
}

function toWords(text: string): Word[] {
  const seen = new Map<string, number>();
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const count = seen.get(word) ?? 0;
      seen.set(word, count + 1);
      return { key: `${word}-${count}`, text: word };
    });
}

type Mode = "pending" | "ready" | "done";

export function SplitText({
  as: Tag = "p",
  text,
  delay,
  style,
  ...props
}: SplitTextProps) {
  const ref = useRef<HTMLElement>(null);
  const words = toWords(text);
  const [mode, setMode] = useState<Mode>("pending");
  const [lines, setLines] = useState<number[][]>([]);
  const played = useRef(false);
  const [fontsIn, setFontsIn] = useState(false);

  // Line breaks depend on the font, so wait for the page's fonts (up to
  // 1.2s, as lib/reveal.ts does) before measuring them.
  useLayoutEffect(() => {
    if (fontsIn) return;
    const fonts = document.fonts;
    if (!fonts || fonts.status === "loaded") {
      setFontsIn(true);
      return;
    }
    let live = true;
    const done = () => {
      if (live) setFontsIn(true);
    };
    const timer = window.setTimeout(done, 1200);
    fonts.ready.then(done, done);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [fontsIn]);

  // Fonts that arrive after the wait (slow connection) change the breaks:
  // measure again if it hasn't played yet.
  useLayoutEffect(() => {
    const fonts = document.fonts;
    if (!fonts || mode !== "ready") return;
    const onDone = () => {
      if (!played.current) setMode("pending");
    };
    fonts.addEventListener("loadingdone", onDone);
    return () => fonts.removeEventListener("loadingdone", onDone);
  }, [mode]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || mode !== "pending" || !fontsIn) return;
    if (!document.documentElement.hasAttribute("data-reveal")) {
      setMode("done");
      return;
    }
    const groups: number[][] = [];
    let top: number | null = null;
    el.querySelectorAll<HTMLElement>("[data-word]").forEach((span, i) => {
      const y = Math.round(span.offsetTop);
      if (top === null || Math.abs(y - top) > 2) {
        groups.push([]);
        top = y;
      }
      groups[groups.length - 1]?.push(i);
    });
    setLines(groups);
    setMode("ready");
  }, [mode, fontsIn]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onStart = () => {
      played.current = true;
    };
    const onEnd = () => setMode("done");
    el.addEventListener("revealstart", onStart);
    el.addEventListener("revealend", onEnd);
    return () => {
      el.removeEventListener("revealstart", onStart);
      el.removeEventListener("revealend", onEnd);
    };
  }, []);

  useLayoutEffect(() => {
    if (mode !== "ready") return;
    let width = window.innerWidth;
    const onResize = () => {
      if (played.current || window.innerWidth === width) return;
      width = window.innerWidth;
      setMode("pending");
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [mode]);

  const delayStyle =
    delay !== undefined
      ? ({ "--reveal-delay": `${delay}s` } as CSSProperties)
      : undefined;

  return (
    <Tag
      ref={ref as never}
      data-reveal-group="lines"
      data-split={mode}
      style={{ ...delayStyle, ...style }}
      {...props}
    >
      {mode === "ready"
        ? lines.map((line) => (
            <span key={line[0]} className="split-mask">
              <span className="reveal-line block">
                {line.map((i, n) => (
                  <span key={i}>
                    {n > 0 && " "}
                    {words[i]?.text}
                  </span>
                ))}
              </span>
            </span>
          ))
        : words.map((w, i) => (
            <Fragment key={w.key}>
              {i > 0 && " "}
              <span data-word="">{w.text}</span>
            </Fragment>
          ))}
    </Tag>
  );
}
