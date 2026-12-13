"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, setNewPassword, signIn, signInWithGoogle, signUp, type FormState } from "./actions";
import type { PlanId } from "@/lib/plans";

function Field(props: { label: string; name: string; type?: string; autoComplete?: string; defaultValue?: string; hint?: string; minLength?: number }) {
  const id = `f-${props.name}`;
  return (
    <div className="sn-field">
      <label className="sn-field__label" htmlFor={id}>{props.label}</label>
      <input
        className="sn-input"
        id={id}
        name={props.name}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        defaultValue={props.defaultValue}
        minLength={props.minLength}
        required
      />
      {props.hint && <span className="sn-field__hint">{props.hint}</span>}
    </div>
  );
}

// "Ga verder met Google": a separate small form, so it never sends the e-mail and password fields along.
export function GoogleButton({ text = "Ga verder met Google", note }: { text?: string; note?: React.ReactNode }) {
  return (
    <>
      <form action={signInWithGoogle}>
        <button className="sn-pbtn sn-pbtn--line sn-pbtn--lg sn-pbtn--block sn-google">
          <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          {text}
        </button>
      </form>
      {note && <p className="sn-body-s sn-muted sn-google__note">{note}</p>}
      <p className="sn-or" aria-hidden="true"><span>of met e-mail</span></p>
    </>
  );
}

const LINK_MESSAGES: Record<string, { text: string; ok?: boolean }> = {
  link: { text: "Die link werkt niet. Log in, of meld je opnieuw aan als je nog geen account hebt." },
  verlopen: { text: "Die link is verlopen. Log in met je e-mailadres en wachtwoord, of meld je opnieuw aan." },
  bevestigd: { text: "Je e-mailadres is bevestigd. Log nu in.", ok: true },
  google: { text: "Inloggen met Google lukte niet. Probeer het nog eens, of log in met je e-mailadres." },
};

export function SignInForm({ notice }: { notice?: string }) {
  const msg = notice ? LINK_MESSAGES[notice] : undefined;
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <form action={action} className="sn-stack">
      {msg && !state.error && (
        <p className={`sn-notice ${msg.ok ? "sn-notice--ok" : "sn-notice--error"}`} role={msg.ok ? "status" : "alert"}>
          {msg.text}
        </p>
      )}
      {state.error && <p className="sn-notice sn-notice--error" role="alert">{state.error}</p>}
      <Field label="E-mail" name="email" type="email" autoComplete="email" defaultValue={state.email} />
      <div className="sn-field">
        <div className="sn-auth2__labelrow">
          <label className="sn-field__label" htmlFor="f-password">Wachtwoord</label>
          <Link href="/wachtwoord-vergeten" className="sn-auth2__link">Vergeten?</Link>
        </div>
        <input className="sn-input" id="f-password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="sn-pbtn sn-pbtn--ink sn-pbtn--lg sn-pbtn--block" disabled={pending}>
        {pending ? "Bezig met inloggen…" : "Inloggen"}
      </button>
      <p className="sn-auth2__alt">Nog geen account? <Link href="/aanmelden" className="sn-auth2__link">Probeer 14 dagen gratis</Link></p>
    </form>
  );
}

export function SignUpForm({ plan, inviteToken }: { plan: PlanId; inviteToken?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, {});
  if (state.sent) {
    return (
      <div className="sn-stack" role="status">
        <p className="sn-notice sn-notice--ok">
          Check je mail. We stuurden een link naar {state.email}. Klik erop en je proefperiode begint.
        </p>
        <Link href="/inloggen" className="sn-pbtn sn-pbtn--line sn-pbtn--lg sn-pbtn--block">Naar inloggen</Link>
      </div>
    );
  }
  return (
    <form action={action} className="sn-stack">
      {state.error && <p className="sn-notice sn-notice--error" role="alert">{state.error}</p>}
      <input type="hidden" name="plan" value={plan} />
      {inviteToken && <input type="hidden" name="invite_token" value={inviteToken} />}
      <Field label="Je naam" name="full_name" autoComplete="name" />
      {!inviteToken && (
        <Field label="Naam van je bureau" name="agency_name" autoComplete="organization" hint="Freelancer? Vul dan je eigen bedrijfsnaam in." />
      )}
      <Field label="E-mailadres" name="email" type="email" autoComplete="email" defaultValue={state.email} />
      <Field label="Wachtwoord" name="password" type="password" autoComplete="new-password" minLength={8} hint="Minstens 8 tekens." />
      <button className="sn-pbtn sn-pbtn--ink sn-pbtn--lg sn-pbtn--block" disabled={pending}>
        {pending ? "Account maken…" : inviteToken ? "Maak je account" : "Start je 14 dagen gratis"}
      </button>
      <p className="sn-body-s sn-muted">
        Met je account ga je akkoord met de <Link href="/voorwaarden">voorwaarden</Link> en de <Link href="/verwerkersovereenkomst">verwerkersovereenkomst</Link>. Lees ook hoe we met je <Link href="/privacy">privacy</Link> omgaan.
      </p>
      <p className="sn-body-s sn-muted">Geen creditcard nodig. Al een account? <Link href="/inloggen">Log in</Link></p>
    </form>
  );
}

const RESET_MESSAGES: Record<string, string> = {
  link: "Die link werkt niet meer. Vraag hieronder een nieuwe aan.",
  browser: "Open de link in dezelfde browser waarin je hem aanvroeg, of vraag hieronder een nieuwe aan.",
};

export function ResetRequestForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, {});
  if (state.sent) {
    return (
      <div className="sn-stack" role="status">
        <p className="sn-notice sn-notice--ok">
          Als er een account is met {state.email}, staat er nu een mail in je inbox. Klik op de link om een nieuw wachtwoord te kiezen. Geen mail? Kijk ook in je spam.
        </p>
        <Link href="/inloggen" className="sn-pbtn sn-pbtn--line sn-pbtn--lg sn-pbtn--block">Naar inloggen</Link>
      </div>
    );
  }
  const msg = notice ? RESET_MESSAGES[notice] : undefined;
  return (
    <form action={action} className="sn-stack">
      {msg && !state.error && <p className="sn-notice sn-notice--error" role="alert">{msg}</p>}
      {state.error && <p className="sn-notice sn-notice--error" role="alert">{state.error}</p>}
      <Field label="E-mailadres" name="email" type="email" autoComplete="email" defaultValue={state.email} />
      <button className="sn-pbtn sn-pbtn--ink sn-pbtn--lg sn-pbtn--block" disabled={pending}>
        {pending ? "Bezig met versturen…" : "Stuur een link"}
      </button>
      <p className="sn-body-s sn-muted">Weet je het weer? <Link href="/inloggen">Log in</Link></p>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(setNewPassword, {});
  return (
    <form action={action} className="sn-stack">
      {state.error && <p className="sn-notice sn-notice--error" role="alert">{state.error}</p>}
      <Field label="Nieuw wachtwoord" name="password" type="password" autoComplete="new-password" minLength={8} hint="Minstens 8 tekens." />
      <Field label="Nog een keer" name="password_again" type="password" autoComplete="new-password" minLength={8} />
      <button className="sn-pbtn sn-pbtn--ink sn-pbtn--lg sn-pbtn--block" disabled={pending}>
        {pending ? "Bezig met opslaan…" : "Sla wachtwoord op"}
      </button>
    </form>
  );
}
