"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Spinner, toast } from "@/components/Feedback";
import { deleteLeads } from "../actions";

// Deletes this lead after a clear question. The weekly search will not suggest the company again.
export function DeleteLead({ leadId, company }: { leadId: string; company: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const remove = () => {
    if (!window.confirm(`${company} verwijderen uit je leads? Berichten, stappenplan en taken van deze lead gaan ook weg. Seinlo stelt dit bedrijf daarna niet meer voor.`)) return;
    start(async () => {
      const r = await deleteLeads([leadId]);
      if (!r.ok) return toast(r.message, "error");
      toast(`${company} is verwijderd.`);
      router.push("/app/leads");
    });
  };
  return (
    <button type="button" className="sn-pbtn sn-pbtn--line" onClick={remove} disabled={pending} title="Verwijder deze lead">
      {pending ? <Spinner /> : <Trash2 aria-hidden="true" />}
      Verwijder
    </button>
  );
}
