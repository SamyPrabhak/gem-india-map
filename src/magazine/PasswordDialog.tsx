import { useEffect, useRef, useState } from "react";
import { KeyRound, LoaderCircle, X } from "lucide-react";
import type { Issue } from "@/content/issues";
import { unlockMagazine } from "@/lib/magazine.functions";

export function PasswordDialog({ onClose, onUnlock }: { onClose: () => void; onUnlock: (issue: Issue) => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await unlockMagazine({ data: { password } });
      if (!result.unlocked) {
        setError("That password does not match. Please try again.");
        setPassword("");
        return;
      }
      onUnlock(result.issue);
    } catch {
      setError("We couldn't open the issue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="magazine-password-title"
      className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md border border-border bg-card p-7 text-card-foreground shadow-float sm:p-9"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" onClick={onClose} aria-label="Close password prompt" className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground transition hover:bg-foreground/10 hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
        <KeyRound className="h-7 w-7 text-primary" aria-hidden="true" />
        <p className="mt-5 font-sans text-[11px] uppercase tracking-[0.25em] text-primary">The Living Magazine</p>
        <h2 id="magazine-password-title" className="mt-2 font-display text-4xl leading-tight">A private reading room</h2>
        <p className="mt-4 font-serif text-lg leading-relaxed text-muted-foreground">
          The cover and opening pages are yours to browse. Enter the shared password to turn through the full issue.
        </p>
        <form className="mt-6" onSubmit={submit}>
          <label htmlFor="magazine-password" className="font-sans text-sm font-medium">Magazine password</label>
          <input
            ref={inputRef}
            id="magazine-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 min-h-12 w-full rounded-sm border border-input bg-background/50 px-4 font-sans text-base text-foreground outline-none transition focus:border-primary focus:ring-1 focus:ring-primary"
            required
          />
          {error && <p role="alert" className="mt-3 font-sans text-sm text-primary">{error}</p>}
          <button
            type="submit"
            disabled={busy || !password}
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-primary px-5 font-sans text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {busy ? "Opening the issue" : "Open the full issue"}
          </button>
        </form>
        <p className="mt-4 text-center font-sans text-xs leading-relaxed text-muted-foreground">Your access stays on this device for seven days.</p>
      </div>
    </div>
  );
}
