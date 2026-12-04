export function ArrowUpRight({ className = "" }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${className}`}
    >
      <path
        d="M3.5 8.5l5-5M4.5 3.5h4v4"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

interface SideArrowProps {
  className?: string;
  nudge?: boolean;
}

export function ArrowLeft({ className = "", nudge = true }: SideArrowProps) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`h-3 w-3 shrink-0 transition-transform duration-300 ${
        nudge ? "group-hover:-translate-x-0.5" : ""
      } ${className}`}
    >
      <path
        d="M10 6H2M5.5 2.5L2 6l3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function ArrowRight({ className = "", nudge = true }: SideArrowProps) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`h-3 w-3 shrink-0 transition-transform duration-300 ${
        nudge ? "group-hover:translate-x-0.5" : ""
      } ${className}`}
    >
      <path
        d="M2 6h8M6.5 2.5L10 6 6.5 9.5"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function ArrowUp({ className = "" }: { className?: string }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className={`h-3 w-3 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 ${className}`}
    >
      <path
        d="M6 10V2M2.5 5.5L6 2l3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}
