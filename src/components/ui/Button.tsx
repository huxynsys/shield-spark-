import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";

type Variant = "primary" | "secondary";

type ButtonProps = {
  children: ReactNode;
  variant?: Variant;
  className?: string;
  href?: string;
  /** For links to other sites: opens a new tab safely and tells screen readers so. */
  external?: boolean;
  /** For links to a file: a plain link that downloads it, announced to screen readers. */
  download?: boolean;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLElement>;
};

const BASE =
  "inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-linear-to-r from-primary-light to-primary text-background hover:opacity-90",
  secondary: "border border-white/20 text-foreground hover:border-primary hover:text-primary-light",
};

export function Button({
  children,
  variant = "primary",
  className,
  href,
  external,
  download,
  type = "button",
  disabled,
  onClick,
}: ButtonProps) {
  const classes = [BASE, VARIANTS[variant], className].filter(Boolean).join(" ");

  if (href && external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} onClick={onClick}>
        {children}{" "}
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    );
  }
  if (href && download) {
    return (
      <a href={href} download className={classes} onClick={onClick}>
        {children} <span className="sr-only">(downloads a file)</span>
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} className={classes} onClick={onClick}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}
