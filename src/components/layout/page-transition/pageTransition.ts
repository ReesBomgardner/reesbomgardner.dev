import { noiseCover } from "@/components/layout/page-transition/noiseCover";
import { stillCopy } from "@/components/layout/page-transition/stillCopy";
import { mixRgb, rgbHex, toRgb } from "@/lib/color";
import { revealMarkers } from "@/lib/reveal";

/**
 * The page transition: the page shrinks into a sheet on the accent, patches
 * cover it, the new page is swapped in underneath, they lift off, and it
 * grows to fill the screen (about 1.2s).
 *
 * The old page is a still copy laid in the page; the new one is the real
 * page cut to a sheet. Only the page moves: the menu and its chips are its
 * siblings in the shell, and stay live above the sheets. Every frame sets
 * the sheets and the colour around them together. On phones that colour is
 * also the page's background and theme-color, since Safari's bars float
 * over the page and are tinted from it; on computers it's its own layer
 * behind the page, so Safari's toolbar stays put.
 *
 * It never leaves the page covered: frames stopping (a hidden tab), the
 * window changing width or turning, back/forward mid-way, or an error end it
 * at once on the new page. Everything it changes is recorded and put back
 * exactly, the page can't scroll under it, and its WebGL context is freed
 * each time.
 *
 * Wired up in components/layout/PageTransitions.tsx; the page's entrances
 * wait for it through data-reveal-hold (lib/reveal.ts).
 */

const SHEET_SCALE = 0.92;
const SHEET_RADIUS = 12;

export const TRANSITION_MS = {
  shrink: 300,
  cover: 240,
  uncover: 300,
  grow: 340,
};

export interface PageSwap {
  navigate: () => Promise<void>;
  release: () => void;
  done: () => void;
}

export interface PageTransitionOptions {
  menuClose: { ms: number; easing: string };
}

const SHELL = "#top";
const PAGE = "[data-page]";
const MENU_VEIL = "[data-menu-veil]";
const NAV_CHIP = "[data-nav-chip]";
const CANVAS_HOST = "[data-canvas-host]";
const CANVAS_STILL = "[data-canvas-still]";

export function runPageTransition(
  swap: PageSwap,
  { menuClose }: PageTransitionOptions,
) {
  const root = document.documentElement;
  const body = document.body;
  const shell = document.querySelector<HTMLElement>(SHELL);
  const page = shell?.querySelector<HTMLElement>(PAGE);
  if (!shell || !page) {
    void swap.navigate().finally(() => {
      swap.release();
      swap.done();
    });
    return;
  }
  const styles = styleLedger();
  const css = getComputedStyle(root);
  const settle = bezierFrom(css.getPropertyValue("--ease-settle"));
  const paper = toRgb("var(--paper)");
  const paperHex = rgbHex(paper);
  const accent = toRgb("var(--accent-vivid)");
  const shadow = css.getPropertyValue("--shadow-plate").trim();

  const tint = barsOverPage() ? browserTint() : null;
  const backdrop = document.createElement("div");
  backdrop.setAttribute("aria-hidden", "true");
  // First in the page and without a z-index, so it paints under the page
  // (which shows it only where it's cut to a sheet) but over the body's own
  // background.
  backdrop.style.cssText = "position:fixed;inset:0;pointer-events:none";
  if (!tint) body.prepend(backdrop);
  const surround = (k: number) => {
    const hex = rgbHex(mixRgb(paper, accent, k));
    if (tint) tint.set(hex);
    else backdrop.style.backgroundColor = hex;
  };

  // The whole screen (with what Safari keeps behind its toolbar) shrinks
  // evenly about its middle, so all of it stays in view. k: 0 full screen,
  // 1 fully a sheet.
  const H = screenHeight();
  const W = shell.offsetWidth;
  const mid = innerHeight / 2;
  const scaleAt = (k: number) => 1 - (1 - SHEET_SCALE) * k;
  const radiusAt = (k: number) => (SHEET_RADIUS * k) / scaleAt(k);

  const startY = scrollY;
  const sheet = document.createElement("div");
  sheet.setAttribute("aria-hidden", "true");
  sheet.inert = true;
  Object.assign(sheet.style, {
    position: "absolute",
    left: "0",
    width: "100%",
    height: `${H}px`,
    overflow: "hidden",
    zIndex: "45",
    background: paperHex,
    transformOrigin: `50% ${mid}px`,
    pointerEvents: "none",
  });
  const { copy, afterInsert } = stillCopy(page, {
    // Out of reach of the reveal script, which would hide and replay it.
    stripClasses: revealMarkers.classes,
    stripAttributes: revealMarkers.attributes,
    // A WebGL canvas (the pond) copies blank; its still stands in.
    onCanvas: (canvas) => {
      const still = canvas
        .closest(CANVAS_HOST)
        ?.querySelector<HTMLElement>(CANVAS_STILL);
      if (still) still.style.opacity = "1";
      canvas.remove();
    },
  });
  const veil = copy.querySelector<HTMLElement>(MENU_VEIL);
  Object.assign(copy.style, {
    position: "absolute",
    top: `${-startY}px`,
    left: "0",
    width: `${W}px`,
  });
  sheet.append(copy);
  const place = () => {
    sheet.style.top = `${scrollY}px`;
  };
  const shapeSheet = (k: number) => {
    sheet.style.transform = `scale(${scaleAt(k)})`;
    sheet.style.borderRadius = `${radiusAt(k)}px`;
    sheet.style.boxShadow = k > 0 ? shadow : "none";
  };
  // The new page, cut to the same sheet. (The scale property, not
  // transform, which Motion sets on this element for the menu's push.)
  const shapePage = (k: number) => {
    const top = scrollY;
    styles.set(page, "transform-origin", `50% ${top + mid}px`);
    styles.set(page, "scale", `${scaleAt(k)}`);
    styles.set(
      page,
      "clip-path",
      `inset(${top}px 0 ${Math.max(0, page.offsetHeight - top - H)}px 0 round ${radiusAt(k)}px)`,
    );
  };
  place();
  addEventListener("scroll", place, { passive: true });
  body.append(sheet);
  afterInsert();
  styles.set(page, "visibility", "hidden");
  styles.set(page, "background-color", paperHex);
  styles.set(shell, "background-color", "transparent");
  const showChips = hideWhileRunning(() =>
    document.querySelectorAll<HTMLElement>(NAV_CHIP),
  );
  const unlock = lockScroll();
  if (veil) {
    void sheet.offsetWidth;
    const t = `${menuClose.ms}ms ${menuClose.easing}`;
    copy.style.transition = `transform ${t}`;
    copy.style.transform = "none";
    veil.style.transition = `opacity ${t}`;
    veil.style.opacity = "0";
  }

  // Patches cover the old sheet, the new page is swapped in underneath,
  // and they lift off it. (Showing the new page through the old in patches,
  // with a mask, flickered in Safari: it redraws a masked, scaled, clipped
  // page late.)
  const coverCanvas = document.createElement("canvas");
  coverCanvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  coverCanvas.width = Math.round(W);
  coverCanvas.height = Math.round(H);
  sheet.append(coverCanvas);
  const cover = noiseCover(coverCanvas, {
    fill: toRgb(
      root.dataset.theme === "light"
        ? "color-mix(in oklab, var(--paper), var(--ink) 12%)"
        : "var(--surface)",
    ),
  });
  cover.draw(0);

  let landed = false;
  let navigating: Promise<void> | null = null;
  const navigate = () => {
    navigating ??= swap.navigate().then(() => {
      landed = true;
    });
    return navigating;
  };
  void navigate();

  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    stopWatching();
    unlock();
    styles.restore();
    tint?.restore();
    removeEventListener("scroll", place);
    cover.dispose();
    sheet.remove();
    backdrop.remove();
    showChips();
    swap.release();
    swap.done();
  };
  const end = () => void navigate().finally(finish);
  const stopWatching = abortOn(end);

  const { shrink, cover: covering, uncover, grow } = TRANSITION_MS;
  let phase: "shrink" | "cover" | "uncover" | "grow" = "shrink";
  // From the open menu, the menu closes first and the sheet only starts
  // once it has mostly gone (its ease-out has done ~95% of the move by 60%
  // of its time), so the two don't play over each other.
  const delay = veil ? menuClose.ms * 0.6 : 0;
  let phaseFrom = performance.now() + delay;
  const frame = (now: number) => {
    if (over) return;
    try {
      const since = now - phaseFrom;
      let k = 1;
      if (phase === "shrink") {
        const a = Math.max(0, Math.min(1, since / shrink));
        k = settle(a);
        shapeSheet(k);
        if (a >= 1) {
          phase = "cover";
          phaseFrom = now;
        }
      } else if (phase === "cover") {
        const c = Math.min(1, since / covering);
        cover.draw(c * c);
        if (c >= 1 && landed) {
          copy.remove();
          sheet.style.background = "transparent";
          sheet.style.boxShadow = "none";
          styles.set(page, "visibility", "visible");
          shapePage(1);
          swap.release();
          phase = "uncover";
          phaseFrom = now;
        }
      } else if (phase === "uncover") {
        const u = Math.min(1, since / uncover);
        cover.draw(1 - settle(u));
        if (u >= 1) {
          cover.dispose();
          sheet.remove();
          phase = "grow";
          phaseFrom = now;
        }
      } else {
        const g = Math.min(1, since / grow);
        k = 1 - settle(g);
        shapePage(k);
        if (g >= 1) {
          finish();
          return;
        }
      }
      surround(k);
      requestAnimationFrame(frame);
    } catch {
      end();
    }
  };
  requestAnimationFrame(frame);
  // Never leave the page covered if frames stop.
  setTimeout(end, delay + shrink + covering + uncover + grow + 2500);
}

/** A CSS cubic-bezier() as a function, so the script follows globals.css. */
function bezierFrom(value: string) {
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] =
    value.match(/-?[\d.]+/g)?.map(Number) ?? [];
  return cubicBezier(x1, y1, x2, y2);
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (s: number, a: number, b: number) =>
    3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let s = t;
    for (let i = 0; i < 24; i++) {
      if (at(s, x1, x2) < t) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
    return at(s, y1, y2);
  };
}

/** The full screen's height, with what Safari keeps behind its toolbar. */
function screenHeight() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;top:0;height:100lvh;width:1px";
  document.body.append(probe);
  const h = probe.getBoundingClientRect().height || innerHeight;
  probe.remove();
  return h;
}

const barsOverPage = () =>
  !matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Safari's bars on phones: the strip around the camera takes its colour
 * from theme-color and the page's background. set(hex) and restore().
 */
function browserTint() {
  const root = document.documentElement;
  const metas = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  const before = Array.from(metas, (m) => m.content);
  let now = "";
  return {
    set: (hex: string) => {
      if (hex === now) return;
      now = hex;
      root.style.backgroundColor = hex;
      document.body.style.backgroundColor = hex;
      for (const m of metas) m.content = hex;
    },
    restore: () => {
      root.style.removeProperty("background-color");
      document.body.style.removeProperty("background-color");
      metas.forEach((m, i) => {
        m.content = before[i] ?? m.content;
      });
    },
  };
}

/**
 * Inline styles set while it runs, recorded so they're put back exactly as
 * they were (not just cleared, which would drop one the page had set).
 */
function styleLedger() {
  const saved = new Map<HTMLElement, Map<string, [string, string]>>();
  return {
    set: (el: HTMLElement, prop: string, value: string) => {
      let props = saved.get(el);
      if (!props) {
        props = new Map();
        saved.set(el, props);
      }
      if (!props.has(prop))
        props.set(prop, [
          el.style.getPropertyValue(prop),
          el.style.getPropertyPriority(prop),
        ]);
      el.style.setProperty(prop, value);
    },
    restore: () => {
      for (const [el, props] of saved)
        for (const [prop, [value, priority]] of props)
          if (value) el.style.setProperty(prop, value, priority);
          else el.style.removeProperty(prop);
      saved.clear();
    },
  };
}

function hideWhileRunning(find: () => Iterable<HTMLElement>) {
  const easing = "cubic-bezier(0.33, 1, 0.68, 1)";
  let hiding = true;
  for (const el of find()) {
    el.style.transition = `opacity 200ms ${easing}`;
    el.style.opacity = "0";
  }
  const keep = () => {
    if (!hiding) return;
    for (const el of find())
      if (el.style.opacity !== "0") {
        el.style.transition = "none";
        el.style.opacity = "0";
      }
    requestAnimationFrame(keep);
  };
  requestAnimationFrame(keep);
  return () => {
    if (!hiding) return;
    hiding = false;
    for (const el of find()) {
      el.style.transition = `opacity 400ms ${easing}`;
      el.style.opacity = "1";
    }
    setTimeout(() => {
      for (const el of find()) {
        el.style.removeProperty("transition");
        el.style.removeProperty("opacity");
      }
    }, 450);
  };
}

/**
 * The page doesn't scroll while it runs (wheel, touch, keys). On window, in
 * the capture phase, so smooth scrolling (Lenis) never sees the events.
 * Returns unlock().
 */
function lockScroll() {
  const KEYS = new Set([
    " ",
    "PageUp",
    "PageDown",
    "Home",
    "End",
    "ArrowUp",
    "ArrowDown",
  ]);
  const stop = (e: Event) => {
    if (e instanceof KeyboardEvent && !KEYS.has(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const opts = { capture: true, passive: false } as const;
  addEventListener("wheel", stop, opts);
  addEventListener("touchmove", stop, opts);
  addEventListener("keydown", stop, opts);
  return () => {
    removeEventListener("wheel", stop, opts);
    removeEventListener("touchmove", stop, opts);
    removeEventListener("keydown", stop, opts);
  };
}

/**
 * Ends it early when carrying on would go wrong: the window changes width
 * or turns (the measurements are stale), the tab is hidden, or back/forward
 * mid-way. Width only: on phones the height changes whenever Safari's
 * toolbar grows or shrinks, which a page change (scrolling to the top)
 * causes. Returns stop watching.
 */
function abortOn(abort: () => void) {
  const width = innerWidth;
  const onResize = () => {
    if (innerWidth !== width) abort();
  };
  const onHidden = () => {
    if (document.visibilityState === "hidden") abort();
  };
  addEventListener("resize", onResize);
  addEventListener("orientationchange", abort);
  addEventListener("popstate", abort);
  document.addEventListener("visibilitychange", onHidden);
  return () => {
    removeEventListener("resize", onResize);
    removeEventListener("orientationchange", abort);
    removeEventListener("popstate", abort);
    document.removeEventListener("visibilitychange", onHidden);
  };
}
