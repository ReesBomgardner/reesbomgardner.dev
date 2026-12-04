export interface StillCopyOptions {
  stripClasses?: string[];
  stripAttributes?: string[];
  onCanvas?: (copy: HTMLCanvasElement, original: HTMLCanvasElement) => void;
  margin?: number;
}

export function stillCopy(page: HTMLElement, options: StillCopyOptions = {}) {
  const {
    stripClasses = [],
    stripAttributes = [],
    onCanvas,
    margin = 200,
  } = options;
  const h = innerHeight;
  const onScreen = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.bottom > -margin && r.top < h + margin && r.width > 0;
  };
  const scrolled: [number, number][] = [];
  page.querySelectorAll<HTMLElement>("*").forEach((el) => {
    if (el.scrollLeft || el.scrollTop) {
      el.setAttribute("data-still-scroll", String(scrolled.length));
      scrolled.push([el.scrollLeft, el.scrollTop]);
    }
  });
  const copy = page.cloneNode(true) as HTMLElement;
  for (const el of page.querySelectorAll("[data-still-scroll]"))
    el.removeAttribute("data-still-scroll");

  copy.removeAttribute("id");
  for (const el of copy.querySelectorAll("[id]"))
    if (!el.closest("svg")) el.removeAttribute("id");
  if (stripClasses.length)
    for (const el of copy.querySelectorAll<HTMLElement>(
      stripClasses.map((c) => `.${CSS.escape(c)}`).join(","),
    ))
      el.classList.remove(...stripClasses);
  for (const attr of stripAttributes)
    for (const el of copy.querySelectorAll(`[${CSS.escape(attr)}]`))
      el.removeAttribute(attr);

  // Pictures exactly as shown, so none reloads blank; only those on screen
  // are decoded at once (a long page has dozens).
  const imgs = page.querySelectorAll("img");
  copy.querySelectorAll("img").forEach((img, i) => {
    const from = imgs[i];
    if (!from) return;
    if (from.currentSrc) {
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.src = from.currentSrc;
    }
    const visible = onScreen(from);
    img.loading = visible ? "eager" : "lazy";
    img.decoding = visible ? "sync" : "async";
  });
  const canvases = page.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => {
    const from = canvases[i];
    if (!from) return;
    if (onCanvas) {
      onCanvas(canvas, from);
      return;
    }
    canvas.width = from.width;
    canvas.height = from.height;
    try {
      canvas.getContext("2d")?.drawImage(from, 0, 0);
    } catch {}
  });
  const videos = page.querySelectorAll("video");
  copy.querySelectorAll("video").forEach((video, i) => {
    const from = videos[i];
    const still = document.createElement("canvas");
    still.className = video.className;
    still.style.cssText = video.style.cssText;
    if (from) {
      still.width = from.videoWidth || from.clientWidth;
      still.height = from.videoHeight || from.clientHeight;
      try {
        still
          .getContext("2d")
          ?.drawImage(from, 0, 0, still.width, still.height);
      } catch {}
    }
    video.replaceWith(still);
  });
  const frames = page.querySelectorAll("iframe");
  copy.querySelectorAll("iframe").forEach((frame, i) => {
    const box = document.createElement("div");
    box.className = frame.className;
    box.style.cssText = frame.style.cssText;
    const from = frames[i];
    if (from) {
      box.style.width = `${from.offsetWidth}px`;
      box.style.height = `${from.offsetHeight}px`;
    }
    frame.replaceWith(box);
  });
  const fields = page.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >("input, textarea, select");
  copy
    .querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >("input, textarea, select")
    .forEach((field, i) => {
      const from = fields[i];
      if (!from) return;
      if (
        field instanceof HTMLInputElement &&
        from instanceof HTMLInputElement
      ) {
        if (from.type === "file") return;
        field.checked = from.checked;
      }
      field.value = from.value;
    });

  const afterInsert = () => {
    for (const el of copy.querySelectorAll<HTMLElement>(
      "[data-still-scroll]",
    )) {
      const [left = 0, top = 0] =
        scrolled[Number(el.getAttribute("data-still-scroll"))] ?? [];
      el.scrollLeft = left;
      el.scrollTop = top;
      el.removeAttribute("data-still-scroll");
    }
  };
  return { copy, afterInsert };
}
