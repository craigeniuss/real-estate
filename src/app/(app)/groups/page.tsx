import { createDefaultLetterGroups, createGroup, deleteGroup, renameGroup } from "@/lib/actions";
import { listContacts, listGroups } from "@/lib/data";
import { formatGroupLabel, nextLetterGroupName, normalizeLetterGroupName } from "@/lib/groups";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

export default async function GroupsPage() {
  const [groups, contacts] = await Promise.all([listGroups(), listContacts()]);
  const nextLetter = nextLetterGroupName(groups.map((group) => group.name));

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Letter groups</h1>
        <p className="text-muted-foreground">
          Contact groups are A, B, C, D, and so on. Each contact has one letter group. Deleting a
          group leaves those contacts ungrouped.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create letter group</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {groups.length === 0 ? (
            <form action={createDefaultLetterGroups}>
              <Button type="submit">Create A, B, C, and D</Button>
            </form>
          ) : null}
          <form action={createGroup} className="grid gap-3 md:grid-cols-[8rem_1fr_auto]">
            <Field label="Letter" htmlFor="group-name">
              <Input
                id="group-name"
                name="name"
                required
                maxLength={1}
                defaultValue={nextLetter ?? ""}
                placeholder="A"
                className="uppercase"
              />
            </Field>
            <Field label="Description" htmlFor="group-description">
              <Input id="group-description" name="description" />
            </Field>
            <div className="flex items-end">
              <Button type="submit" disabled={!nextLetter}>
                Create group
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {groups.map((group) => {
          const count = contacts.filter((contact) => contact.group_id === group.id).length;
          async function rename(formData: FormData) {
            "use server";
            await renameGroup(group.id, formData);
          }
          async function remove() {
            "use server";
            await deleteGroup(group.id);
          }
          return (
            <Card key={group.id}>
              <CardContent className="grid gap-4 p-5">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <h2 className="text-lg font-semibold">{formatGroupLabel(group.name)}</h2>
                  <p className="text-sm text-muted-foreground">
                    {count} {count === 1 ? "contact" : "contacts"}
                  </p>
                </div>
                <form action={rename} className="grid gap-3 md:grid-cols-[8rem_1fr_auto]">
                  <Field label="Letter" htmlFor={`name-${group.id}`}>
                    <Input
                      id={`name-${group.id}`}
                      name="name"
                      required
                      maxLength={1}
                      defaultValue={normalizeLetterGroupName(group.name) ?? ""}
                      className="uppercase"
                    />
                  </Field>
                  <Field label="Description" htmlFor={`description-${group.id}`}>
                    <Input
                      id={`description-${group.id}`}
                      name="description"
                      defaultValue={group.description ?? ""}
                    />
                  </Field>
                  <div className="flex items-end">
                    <Button type="submit" variant="outline">
                      Save
                    </Button>
                  </div>
                </form>
                <form action={remove}>
                  <Button type="submit" variant="danger" size="sm">
                    Delete group
                  </Button>
                </form>
              </CardContent>
            </Card>
          );
        })}
        {groups.length === 0 ? (
          <EmptyState
            title="No letter groups yet"
            detail="Create A, B, C, and D, or add the next letter group."
          />
        ) : null}
      </div>
    </div>
  );
}
