export interface PathCandidate {
  path: string;
  title: string;
}

function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + cost,
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}

function segments(path: string): string[] {
  return (path.split(/[?#]/)[0] ?? "")
    .split("/")
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part).toLowerCase();
      } catch {
        return part.toLowerCase();
      }
    });
}

export function closestPath(
  path: string,
  candidates: PathCandidate[],
): PathCandidate | null {
  const parts = segments(path);
  let best: { candidate: PathCandidate; score: number } | null = null;

  for (const candidate of candidates) {
    const slug = segments(candidate.path).at(-1);
    if (!slug) continue;
    for (const [i, part] of parts.entries()) {
      const prefix =
        Math.min(part.length, slug.length) >= 3 &&
        (slug.startsWith(part) || part.startsWith(slug));
      const score =
        (prefix
          ? 0
          : distance(part, slug) / Math.max(part.length, slug.length)) +
        (parts.length - 1 - i) * 0.01;
      if (score <= 0.45 && (!best || score < best.score)) {
        best = { candidate, score };
      }
    }
  }
  return best?.candidate ?? null;
}
