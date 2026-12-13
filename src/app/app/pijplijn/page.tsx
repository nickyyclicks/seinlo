import { redirect } from "next/navigation";

// The pipeline is part of Planning now.
export default function PipelinePage() {
  redirect("/app/planning");
}
