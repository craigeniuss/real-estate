"use client";

import { updateRecruitingStage } from "@/lib/recruiting-actions";
import { RECRUITING_STAGES } from "@/lib/recruiting";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export function RecruitingStageForm({
  prospectId,
  stage,
  name,
}: {
  prospectId: string;
  stage: string;
  name: string;
}) {
  return (
    <form action={updateRecruitingStage.bind(null, prospectId)} className="mt-3 grid gap-2">
      <Select name="stage" defaultValue={stage} aria-label={`Stage for ${name}`} className="h-9">
        {RECRUITING_STAGES.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </Select>
      <Button type="submit" variant="outline" size="sm">
        Save stage
      </Button>
    </form>
  );
}
