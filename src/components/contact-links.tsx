"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setContactProperties, setContactRelationships } from "@/lib/actions";
import { CONTACT_RELATIONSHIPS } from "@/lib/board";
import type { ContactLink, ContactRelationship } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

export function ContactLinks({
  contactId,
  properties,
  linkedProperties,
  contacts,
  relationships,
}: {
  contactId: string;
  properties: { id: string; address: string }[];
  linkedProperties: ContactLink[];
  contacts: { id: string; name: string }[];
  relationships: ContactRelationship[];
}) {
  const router = useRouter();
  const [propertyIds, setPropertyIds] = useState(linkedProperties.map((item) => item.id));
  const [related, setRelated] = useState(
    relationships.map((item) => ({ contactId: item.contact_id, relationship: item.relationship })),
  );
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function saveProperties() {
    setPending(true);
    setMessage(null);
    try {
      await setContactProperties(contactId, propertyIds);
      setMessage("Property links saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save property links.");
    } finally {
      setPending(false);
    }
  }

  async function saveRelationships() {
    setPending(true);
    setMessage(null);
    try {
      await setContactRelationships(contactId, related);
      setMessage("Relationships saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save relationships.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6">
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <div className="grid gap-3">
        <h3 className="text-sm font-semibold">Linked properties</h3>
        {properties.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add a property before linking one here.</p>
        ) : (
          properties.map((property) => {
            const checked = propertyIds.includes(property.id);
            return (
              <label key={property.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setPropertyIds((current) =>
                      checked ? current.filter((id) => id !== property.id) : [...current, property.id],
                    )
                  }
                />
                {property.address}
              </label>
            );
          })
        )}
        <div>
          <Button type="button" size="sm" disabled={pending} onClick={() => void saveProperties()}>
            Save property links
          </Button>
        </div>
      </div>
      <div className="grid gap-3">
        <h3 className="text-sm font-semibold">Related contacts</h3>
        {contacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add another contact to create a relationship.</p>
        ) : (
          contacts.map((contact) => {
            const current = related.find((item) => item.contactId === contact.id);
            return (
              <div key={contact.id} className="flex flex-wrap items-center gap-2 text-sm">
                <label className="flex min-w-40 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(current)}
                    onChange={() =>
                      setRelated((items) =>
                        current
                          ? items.filter((item) => item.contactId !== contact.id)
                          : [...items, { contactId: contact.id, relationship: "Related" }],
                      )
                    }
                  />
                  {contact.name}
                </label>
                {current ? (
                  <Select
                    aria-label={`Relationship with ${contact.name}`}
                    className="h-9 w-36"
                    value={current.relationship}
                    onChange={(event) =>
                      setRelated((items) =>
                        items.map((item) =>
                          item.contactId === contact.id
                            ? { ...item, relationship: event.target.value }
                            : item,
                        ),
                      )
                    }
                  >
                    {CONTACT_RELATIONSHIPS.map((label) => (
                      <option key={label} value={label}>
                        {label}
                      </option>
                    ))}
                  </Select>
                ) : null}
              </div>
            );
          })
        )}
        <div>
          <Button type="button" size="sm" disabled={pending} onClick={() => void saveRelationships()}>
            Save relationships
          </Button>
        </div>
      </div>
    </div>
  );
}
