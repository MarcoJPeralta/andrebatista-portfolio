"use client";

import { useState } from "react";

/** Copies the address, for visitors whose mail opens in a browser rather than an app. */
export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn--secondary contact__copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setCopied(true);
          setTimeout(() => setCopied(false), 2200);
        } catch {
          location.href = `mailto:${email}`;
        }
      }}
    >
      {copied ? "Copied" : "Copy email"}
      <span className="sr-only" aria-live="polite">
        {copied ? `${email} copied to the clipboard` : ""}
      </span>
    </button>
  );
}
