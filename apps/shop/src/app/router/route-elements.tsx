import { Spinner } from "@nb/ui";

export function PageFallback() {
  return (
    <div className="grid min-h-[50dvh] place-items-center">
      <Spinner className="size-6 text-primary" />
    </div>
  );
}
