export function ignorePageKeys(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return true;
  const target = e.target as HTMLElement | null;
  if (
    target &&
    (target.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  ) {
    return true;
  }
  return document.querySelector('[role="dialog"]:not([inert])') !== null;
}
