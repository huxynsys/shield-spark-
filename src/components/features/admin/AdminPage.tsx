import type { ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "./AdminIcon";

/** The top of every admin page: one h1, an optional line of help, and the page's main action. */
export function AdminPageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-col gap-3 sm:flex-row sm:shrink-0">{actions}</div>}
    </div>
  );
}

/** A table that scrolls sideways on small screens instead of squeezing its columns. */
export function AdminTable({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-surface/30 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-white/[0.03] [&_thead]:bg-surface/60 [&_thead]:text-xs [&_thead]:uppercase [&_thead]:tracking-wider [&_thead]:text-muted">
      {children}
    </div>
  );
}

/** What to show when a list is empty: what the list is for, and the action that fills it. */
export function EmptyState({ icon, title, children, action }: { icon: AdminIconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-light">
        <AdminIcon name={icon} className="size-6" />
      </span>
      <h2 className="mt-4 font-display text-base font-bold">{title}</h2>
      {children && <p className="mt-1 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
