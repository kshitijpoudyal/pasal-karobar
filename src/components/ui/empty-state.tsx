import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  /** What the person can do about it, usually one button. */
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="squircle bg-surface-container-low p-8 text-center">
      <p className="text-lg font-semibold text-on-surface">{title}</p>
      {description ? (
        <p className="mx-auto mt-2 max-w-prose text-sm text-on-surface-variant">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
