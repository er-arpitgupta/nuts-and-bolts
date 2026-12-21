import { useId } from "react";
import { cn } from "@nb/platform/lib/cn";

/**
 * Small dependency-free bar chart (SVG). Screen readers get a data table instead of the drawing.
 */
export function BarChart({
  data,
  formatValue,
  label,
  className,
  height = 180,
}: {
  data: Array<{ label: string; value: number }>;
  formatValue: (value: number) => string;
  label: string;
  className?: string;
  height?: number;
}) {
  const id = useId();
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <figure className={cn("w-full", className)} aria-labelledby={`${id}-caption`}>
      <figcaption id={`${id}-caption`} className="sr-only">
        {label}
      </figcaption>
      <div className="flex items-end gap-2 sm:gap-3" style={{ height }} aria-hidden="true">
        {data.map((item, index) => {
          const percent = (item.value / max) * 100;
          return (
            <div
              key={item.label}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
            >
              <span className="text-[0.6875rem] font-medium text-fg-muted tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
                {formatValue(item.value)}
              </span>
              <div
                className="w-full max-w-12 origin-bottom animate-grow-y rounded-t-md bg-linear-to-t from-primary/70 to-primary transition-[filter] group-hover:brightness-110"
                style={{
                  height: `${Math.max(percent, item.value > 0 ? 3 : 1)}%`,
                  animationDelay: `${index * 60}ms`,
                }}
              />
              <span className="w-full truncate text-center text-xs text-fg-subtle">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <tbody>
          {data.map((item) => (
            <tr key={item.label}>
              <th scope="row">{item.label}</th>
              <td>{formatValue(item.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
