import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { Info } from "lucide-react";
import { GOOGLE_CLIENT_ID } from "@nb/platform/config/env";
import { useI18n } from "@nb/platform/i18n";
import { useTheme } from "@nb/platform/theme/theme";
import { Skeleton } from "@nb/ui";

type ButtonText = "signin_with" | "signup_with" | "continue_with";

/** Catches anything Google's button might throw so the rest of the form keeps working. */
class GoogleBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Unavailable() {
  const { t } = useI18n();
  return (
    <p className="flex items-start gap-2 rounded-lg border border-dashed border-border-strong bg-surface-2/60 px-3 py-2.5 text-xs text-fg-muted">
      <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      {t("auth.google.unavailable")}
    </p>
  );
}

/**
 * "Sign in with Google" button. The Google script is loaded only on the page that shows it
 * (provider scoped here); if it is blocked or fails, a short notice replaces the button.
 */
export function GoogleSignIn({
  text = "continue_with",
  onCredential,
  onError,
}: {
  text?: ButtonText;
  onCredential: (credential: string) => void;
  onError: () => void;
}) {
  const { t, language } = useI18n();
  const { resolved } = useTheme();
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [width, setWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(Math.min(Math.max(entry?.contentRect.width ?? 0, 200), 400));
      setWidth((current) => (Math.abs(current - next) > 4 ? next : current));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <GoogleOAuthProvider
      clientId={GOOGLE_CLIENT_ID}
      onScriptLoadSuccess={() => setStatus("ready")}
      onScriptLoadError={() => setStatus("failed")}
    >
      <div
        ref={containerRef}
        className="relative flex min-h-10 w-full justify-center [contain:inline-size] [&_iframe]:[color-scheme:light]"
      >
        {status === "failed" ? (
          <Unavailable />
        ) : (
          <>
            {status === "loading" && (
              <>
                <Skeleton className="absolute inset-0 rounded-full" />
                <span className="sr-only" role="status">
                  {t("auth.google.loading")}
                </span>
              </>
            )}
            <GoogleBoundary fallback={<Unavailable />}>
              {width > 0 && (
                <GoogleLogin
                  onSuccess={(response) =>
                    response.credential ? onCredential(response.credential) : onError()
                  }
                  onError={onError}
                  text={text}
                  shape="pill"
                  size="large"
                  theme={resolved === "dark" ? "filled_black" : "outline"}
                  width={width}
                  locale={language}
                  containerProps={{ className: "flex min-h-10 justify-center" }}
                />
              )}
            </GoogleBoundary>
          </>
        )}
      </div>
    </GoogleOAuthProvider>
  );
}
