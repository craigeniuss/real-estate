import { createProperty } from "@/lib/actions";
import { PropertyForm } from "@/components/property-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewPropertyPage() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Add property</h1>
        <p className="text-muted-foreground">Create a listing and set its stage.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Property details</CardTitle>
        </CardHeader>
        <CardContent>
          <PropertyForm action={createProperty} submitLabel="Create property" />
        </CardContent>
      </Card>
    </div>
  );
}
