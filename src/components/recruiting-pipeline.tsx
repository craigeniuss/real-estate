import Link from "next/link";
import { RECRUITING_STAGES, RECRUITING_STAGE_COLORS } from "@/lib/recruiting";
import type { RecruitingProspect } from "@/lib/types";
import { EmptyState } from "@/components/empty-state";
import { RecruitingStageForm } from "@/components/recruiting-stage-form";

export function RecruitingPipeline({ prospects }: { prospects: RecruitingProspect[] }) {
  return (
    <div className="grid gap-3">
      {prospects.length === 0 ? (
        <EmptyState
          title="No recruiting prospects yet"
          detail="Share the public recruiting page, or add a prospect here. New interest lands in New."
        />
      ) : null}
    <div className="flex gap-3 overflow-x-auto pb-2">
      {RECRUITING_STAGES.map((stage) => {
        const items = prospects.filter((prospect) => prospect.stage === stage);
        return (
          <section
            key={stage}
            className="min-w-[16.5rem] flex-1 rounded-xl border border-border bg-card"
          >
            <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: RECRUITING_STAGE_COLORS[stage] }}
                />
                <h2 className="text-sm font-semibold text-foreground">{stage}</h2>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">{items.length}</span>
            </header>
            <div className="grid gap-2 p-3">
              {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">No one in this stage.</p>
              ) : (
                items.map((prospect) => (
                  <article key={prospect.id} className="rounded-lg border border-border bg-background p-3">
                    <Link href={`/contacts/${prospect.contact_id}`} className="font-semibold text-primary">
                      {prospect.name}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[prospect.phone, prospect.email].filter(Boolean).join(" · ") || "No contact method"}
                    </p>
                    {prospect.license_status ? (
                      <p className="mt-1 text-xs text-muted-foreground">{prospect.license_status}</p>
                    ) : null}
                    <RecruitingStageForm
                      prospectId={prospect.id}
                      stage={prospect.stage}
                      name={prospect.name}
                    />
                  </article>
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
    </div>
  );
}
