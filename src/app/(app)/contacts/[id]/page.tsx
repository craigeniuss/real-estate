import { notFound } from "next/navigation";
import { deleteContact, updateContact } from "@/lib/actions";
import { getContact, listGroups } from "@/lib/data";
import { ContactForm } from "@/components/contact-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function ContactDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [contact, groups] = await Promise.all([getContact(id), listGroups()]);
  if (!contact) notFound();

  async function save(formData: FormData) {
    "use server";
    await updateContact(id, formData);
  }

  async function remove() {
    "use server";
    await deleteContact(id);
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">{contact.name}</h1>
        <p className="text-muted-foreground">Edit status, follow-up, and contact details.</p>
      </div>
      {saved ? (
        <p className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
          Contact saved.
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Contact details</CardTitle>
        </CardHeader>
        <CardContent>
          <ContactForm
            action={save}
            groups={groups}
            contact={contact}
            submitLabel="Save changes"
          />
        </CardContent>
      </Card>
      <form action={remove}>
        <Button type="submit" variant="danger">
          Delete contact
        </Button>
      </form>
    </div>
  );
}
