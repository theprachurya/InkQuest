"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      if (mode === "signUp") {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const result = (await response.json()) as { error?: string };
        if (!response.ok) {
          setError(result.error ?? "Unable to create your character.");
          return;
        }
      }

      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
        callbackUrl: "/notebooks",
      });
      if (result?.error) {
        setError("That email and secret code do not match.");
        return;
      }
      window.location.assign(result?.url ?? "/notebooks");
    } catch {
      setError("The realm could not reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="w-full max-w-md relative z-10 mx-auto mt-24">
      {/* JRPG 'Save File' / Login Modal */}
      <div className="bg-surface border-4 border-on-surface shadow-[10px_10px_0px_0px_rgba(28,27,27,1)] p-6 relative -rotate-1">
        {/* Header Area */}
        <div className="border-b-4 border-on-surface pb-4 mb-6">
          <h1 className="font-display-xl text-5xl md:text-6xl text-primary italic uppercase drop-shadow-[2px_2px_0px_#1c1b1b] -skew-x-2 leading-none">{mode === "signIn" ? "LOAD GAME" : "NEW GAME"}</h1>
          <p className="font-label-mono text-label-mono text-on-surface-variant mt-2 uppercase">{mode === "signIn" ? "Authenticate to continue" : "Create a private study vault"}</p>
        </div>

        {/* Form */}
        <form onSubmit={handleCredentialsLogin} className="space-y-6">
          {/* Email Input */}
          <div>
              <label className="block font-label-mono text-label-mono text-on-surface mb-2 uppercase" htmlFor="email">Hero ID (Email)</label>
            <input 
              className="jrpg-input w-full bg-background border-4 border-on-surface font-body-lg text-body-lg text-on-surface px-4 py-3 focus:ring-0 focus:skew-x-[-1deg] focus:border-[#FF2E93] transition-all" 
              id="email" 
              name="email" 
              placeholder="student@studyplanner.com" 
              required 
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Password Input */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block font-label-mono text-label-mono text-on-surface uppercase" htmlFor="password">Secret Code</label>
              {mode === "signUp" && <span className="font-label-mono text-label-mono text-on-surface-variant">12+ characters</span>}
            </div>
            <input 
              className="jrpg-input w-full bg-background border-4 border-on-surface font-body-lg text-body-lg text-on-surface px-4 py-3 focus:ring-0 focus:skew-x-[-1deg] focus:border-[#FF2E93] transition-all" 
              id="password" 
              name="password" 
              placeholder="••••••••" 
              required 
              minLength={mode === "signUp" ? 12 : undefined}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p className="border-4 border-on-surface bg-error px-3 py-2 font-label-mono text-sm text-white" role="alert">{error}</p>}

          {/* Action Buttons */}
          <div className="pt-4 flex flex-col gap-4">
            {/* Primary Login Button (Sticker Style) */}
            <button disabled={isSubmitting} className="sticker-hover w-full bg-primary border-4 border-on-surface brutal-shadow py-4 flex items-center justify-center gap-2 transition-all disabled:opacity-60" type="submit">
              <span className="font-headline-md text-headline-md text-on-primary uppercase italic -skew-x-2">{isSubmitting ? "LOADING..." : mode === "signIn" ? "START SESSION" : "CREATE ACCOUNT"}</span>
              <span className="material-symbols-outlined text-on-primary" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
            </button>
          </div>
        </form>

        {/* Bottom Right Decorative / 'Next' Indicator */}
        <div className="absolute bottom-2 right-2">
          <span className="material-symbols-outlined text-primary animate-pulse text-3xl">play_arrow</span>
        </div>

        {/* Top Left Decorative Level Badge */}
        <div className="absolute -top-4 -left-4 bg-secondary border-4 border-on-surface p-2 shadow-[4px_4px_0px_0px_rgba(28,27,27,1)] rotate-3">
          <span className="font-label-mono text-label-mono text-on-secondary uppercase">LVL 1</span>
        </div>
      </div>

      <div className="text-center mt-8">
        <p className="font-body-md text-body-md text-on-surface">
          {mode === "signIn" ? "New to the realm?" : "Already have a character?"}{" "}
          <button className="font-bold text-primary hover:underline hover:italic" type="button" onClick={() => { setMode(mode === "signIn" ? "signUp" : "signIn"); setError(null); }}>
            {mode === "signIn" ? "Create Character" : "Load Game"}
          </button>
        </p>
      </div>
    </main>
  );
}
