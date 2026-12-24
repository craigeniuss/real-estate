import { EmailSubnav } from "@/components/email/email-subnav";

export default function EmailLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-email
      className="-mx-4 -mt-6 mb-[-7rem] min-h-[calc(100vh-3.5rem)] bg-white px-4 py-8 md:-mx-8 md:mb-[-2rem] md:px-8"
    >
      <div className="mx-auto grid max-w-6xl gap-8">
        <div className="grid gap-4">
          <div>
            <h1 className="font-serif text-3xl text-primary">Email</h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              Lists, subscribers, and templates for buyer and past-client outreach. Nothing is sent
              from this section.
            </p>
          </div>
          <EmailSubnav />
        </div>
        {children}
      </div>
    </div>
  );
}
