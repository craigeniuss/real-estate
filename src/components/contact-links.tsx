"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { setContactProperties, setContactRelationships } from "@/lib/actions";
import { CONTACT_RELATIONSHIPS } from "@/lib/board";
import type { ContactLink, ContactRelationship } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [related, setRelated] = useState(
    relationships.map((item) => ({ contactId: item.contact_id, relationship: item.relationship })),
  );
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const selected = useMemo(
    () => properties.filter((property) => propertyIds.includes(property.id)),
    [properties, propertyIds],
  );
  const needle = query.trim().toLowerCase();
  const matches = useMemo(() => {
    const available = properties.filter((property) => !propertyIds.includes(property.id));
    if (!needle) return available;
    return available.filter((property) => property.address.toLowerCase().includes(needle));
  }, [needle, properties, propertyIds]);

  async function saveProperties(nextIds: string[]) {
    const previous = propertyIds;
    setPropertyIds(nextIds);
    setPending(true);
    setMessage(null);
    try {
      await setContactProperties(contactId, nextIds);
      setMessage("Property links saved.");
      router.refresh();
    } catch (error) {
      setPropertyIds(previous);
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
          <>
            {selected.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {selected.map((property) => (
                  <li
                    key={property.id}
                    className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm"
                  >
                    <span className="truncate">{property.address}</span>
                    <button
                      type="button"
                      className="rounded px-1 text-muted-foreground hover:text-foreground"
                      aria-label={`Remove ${property.address}`}
                      disabled={pending}
                      onClick={() =>
                        void saveProperties(propertyIds.filter((id) => id !== property.id))
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No property addresses linked yet.</p>
            )}
            <div className="relative">
              <Input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setSearchOpen(false), 120);
                }}
                placeholder="Search property addresses"
                aria-label="Search property addresses"
                autoComplete="off"
              />
              {searchOpen ? (
                <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-md border border-border bg-card py-1 shadow-lg">
                  {matches.length === 0 ? (
                    <li className="px-3 py-2 text-sm text-muted-foreground">
                      {needle ? "No matching addresses." : "Every property is already linked."}
                    </li>
                  ) : (
                    matches.map((property) => (
                      <li key={property.id}>
                        <button
                          type="button"
                          className="flex w-full px-3 py-2 text-left text-sm hover:bg-muted"
                          disabled={pending}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setQuery("");
                            void saveProperties([...propertyIds, property.id]);
                          }}
                        >
                          {property.address}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              ) : null}
            </div>
          </>
        )}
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
