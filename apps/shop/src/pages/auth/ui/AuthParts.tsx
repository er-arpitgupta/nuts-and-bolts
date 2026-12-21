import type { ReactNode } from "react";

export function AuthHeading({
  title,
  subtitle,
  icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-8 animate-fade-up">
      {icon && (
        <span
          className="mb-5 grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary-soft-fg [&_svg]:size-6"
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-2 text-sm text-fg-muted sm:text-base">{subtitle}</p>}
    </div>
  );
}

/** "or continue with" divider between the form and other sign-in options. */
export function Divider({ children }: { children: ReactNode }) {
  return (
    <p className="my-6 flex items-center gap-3 text-xs font-medium text-fg-subtle uppercase before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
      {children}
    </p>
  );
}
