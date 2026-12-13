"use client";

import { useActionState, useState } from "react";
import { deleteAccount, type DeleteState } from "./delete-actions";

export function DeleteAccount({ owner, agencyName }: { owner: boolean; agencyName: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  if (!open) {
    return (
      <p>
        <button type="button" className="sn-btn sn-btn--ghost sn-btn--small" onClick={() => setOpen(true)}>
          {owner ? "Verwijder bureau en account" : "Verwijder mijn account"}
        </button>
      </p>
    );
  }
  return (
    <form action={action} className="sn-card sn-stack sn-stack--s">
      <p className="sn-body-s">
        {owner
          ? "Dit verwijdert je bureau voor altijd: alle leads, berichten, stappenplannen, audits en de accounts van je team. Een lopend abonnement stopt meteen. Facturen bewaren we 7 jaar, omdat de belastingregels dat vragen. Dit kun je niet terugdraaien."
          : "Dit verwijdert je eigen account. De leads en het werk van je bureau blijven bij je bureau. Dit kun je niet terugdraaien."}
      </p>
      {state.error && <p className="sn-notice sn-notice--error" role="alert">{state.error}</p>}
      <div className="sn-field">
        <label className="sn-field__label" htmlFor="f-confirm">
          {owner ? `Typ ${agencyName} om te bevestigen` : "Typ verwijder om te bevestigen"}
        </label>
        <input className="sn-input" id="f-confirm" name="confirm" autoComplete="off" required />
      </div>
      <div className="sn-inline">
        <button className="sn-btn sn-btn--primary" disabled={pending}>{pending ? "Bezig met verwijderen…" : "Verwijder voor altijd"}</button>
        <button type="button" className="sn-btn sn-btn--ghost" onClick={() => setOpen(false)} disabled={pending}>Annuleer</button>
      </div>
    </form>
  );
}
