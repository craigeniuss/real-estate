"use client";

import { CONTACT_STATUSES, STATUS_STYLES } from "@/lib/constants";
import type { Contact } from "@/lib/types";
import {
  markLastTouchToday,
  setFollowUpDate,
  updateContactStatus,
} from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function StatusSelect({ contact }: { contact: Contact }) {
  return (
    <form action={updateContactStatus.bind(null, contact.id)}>
      <Select
        name="status"
        aria-label={`Status for ${contact.name}`}
        defaultValue={contact.status}
        className={`h-9 ${STATUS_STYLES[contact.status]}`}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {CONTACT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </Select>
    </form>
  );
}

export function LastTouchButton({ contact }: { contact: Contact }) {
  return (
    <form action={markLastTouchToday.bind(null, contact.id)}>
      <Button type="submit" variant="outline" size="sm">
        Touched today
      </Button>
    </form>
  );
}

export function FollowUpInput({ contact }: { contact: Contact }) {
  return (
    <form action={setFollowUpDate.bind(null, contact.id)}>
      <Input
        type="date"
        name="follow_up_date"
        aria-label={`Follow-up date for ${contact.name}`}
        defaultValue={contact.follow_up_date ?? ""}
        className="h-9 w-[10.5rem]"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      />
    </form>
  );
}

export function ContactQuickActions({ contact }: { contact: Contact }) {
  return (
    <div className="grid gap-2">
      <StatusSelect contact={contact} />
      <div className="flex flex-wrap items-center gap-2">
        <LastTouchButton contact={contact} />
        <FollowUpInput contact={contact} />
      </div>
    </div>
  );
}
