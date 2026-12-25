import type { Metadata } from "next";
import Link from "next/link";
import { PublicRecruitingForm } from "@/components/public-recruiting-form";
import { LISTING_BROKERAGE, LISTING_CALL_LABEL, LISTING_CALL_TEL } from "@/lib/listing-contact";

export const metadata: Metadata = {
  title: `Join ${LISTING_BROKERAGE} | INVESTable`,
  description:
    "A recruiting page for agents who want a stronger commission split, real support, culture, technology, and training.",
};

const VALUE_PROPS = [
  {
    title: "Commission split",
    detail:
      "Keep more of every closing. The split is clear, production is rewarded, and you can see the path as your business grows.",
  },
  {
    title: "Support",
    detail:
      "Transaction help, marketing, and a broker who answers. You spend the day with clients, not chasing paperwork alone.",
  },
  {
    title: "Culture",
    detail:
      "A collaborative floor, not a mill. Agents share listings, cover showings, and celebrate production without racing each other down.",
  },
  {
    title: "Technology",
    detail:
      "INVESTable keeps contacts, follow-ups, listings, and public pages in one place, so your pipeline stays visible on a phone or a desk.",
  },
  {
    title: "Training",
    detail:
      "Onboarding, listing conversations, and weekly coaching. Newer agents get a plan. Producing agents get room to scale.",
  },
];

const STORIES = [
  {
    quote:
      "I wanted a split that respected the work, and a team that still picked up the phone. The first 90 days had a plan, not a slogan.",
    name: "Producing agent, first year",
  },
  {
    quote:
      "The CRM and public listing pages meant I stopped rebuilding the same follow-up list every Monday. I joined for the split and stayed for the systems.",
    name: "Agent who moved a book of business",
  },
  {
    quote:
      "Training was practical: listing appointments, negotiation, and how to use the tools the same day. I was not left to figure it out alone.",
    name: "Newly licensed agent",
  },
];

export default function PublicRecruitingPage() {
  return (
    <div data-public-recruiting className="min-h-screen bg-white text-neutral-800">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 md:px-8">
          <Link href="/" className="font-serif text-xl text-primary">
            INVESTable
          </Link>
          <nav className="flex items-center gap-3 text-sm font-semibold">
            <a href="#why" className="hidden text-neutral-700 hover:text-primary sm:inline">
              Why join
            </a>
            <a
              href="#apply"
              className="inline-flex min-h-10 items-center rounded-md bg-primary px-3 text-primary-foreground"
            >
              Apply
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="bg-white px-4 py-14 md:px-8 md:py-20">
          <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                Careers at {LISTING_BROKERAGE}
              </p>
              <h1 className="mt-3 font-serif text-4xl leading-tight text-primary md:text-5xl">
                Build a real estate business that pays you like an owner.
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-8 text-neutral-600">
                Join a brokerage with a stronger commission split, hands-on support, a collaborative
                culture, INVESTable technology, and training that shows up in your calendar.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#apply"
                  className="inline-flex min-h-12 items-center rounded-md bg-primary px-5 text-base font-semibold text-primary-foreground"
                >
                  Share your interest
                </a>
                <a
                  href={`tel:${LISTING_CALL_TEL}`}
                  className="inline-flex min-h-12 items-center rounded-md border border-primary bg-white px-5 text-base font-semibold text-primary"
                >
                  Call {LISTING_CALL_LABEL}
                </a>
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-primary">What a first conversation covers</p>
              <ul className="mt-4 grid gap-3 text-sm leading-6 text-neutral-700">
                <li>Your production, license status, and what you want next</li>
                <li>How the split, cap, and support actually work here</li>
                <li>A look at INVESTable for contacts, listings, and follow-up</li>
                <li>Whether the culture is a fit before anyone talks about paperwork</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="why" className="scroll-mt-20 px-4 py-14 md:px-8 md:py-16">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Why agents join</p>
            <h2 className="mt-2 font-serif text-3xl text-primary">The offer is more than a desk.</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {VALUE_PROPS.map((item) => (
                <article key={item.title} className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
                  <h3 className="text-xl font-semibold text-black">{item.title}</h3>
                  <p className="mt-2 text-base leading-7 text-neutral-700">{item.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white px-4 py-14 md:px-8 md:py-16">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Success stories</p>
            <h2 className="mt-2 font-serif text-3xl text-primary">Agents who made the move.</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {STORIES.map((story) => (
                <blockquote key={story.name} className="rounded-2xl border border-neutral-200 bg-white p-5">
                  <p className="text-base leading-7 text-neutral-700">“{story.quote}”</p>
                  <footer className="mt-4 text-sm font-semibold text-primary">{story.name}</footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        <section id="apply" className="scroll-mt-20 px-4 py-14 pb-28 md:px-8 md:py-16">
          <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Interest form</p>
              <h2 className="mt-2 font-serif text-3xl text-primary">Tell us you are considering a move.</h2>
              <p className="mt-4 text-base leading-7 text-neutral-600">
                This is a short introduction, not a full application. A broker reviews every submission
                and follows up. Your details stay in the recruiting pipeline.
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 md:p-6">
              <PublicRecruitingForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white px-4 py-10 text-center text-neutral-800 md:px-8">
        <p className="text-lg font-semibold text-primary">{LISTING_BROKERAGE}</p>
        <p className="mt-2 text-sm text-neutral-600">Recruiting conversations stay confidential.</p>
        <p className="mt-4 text-sm">
          <Link href="/" className="font-semibold text-primary underline">
            Back to the public site
          </Link>
        </p>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white p-3 md:hidden">
        <a
          href="#apply"
          className="flex min-h-12 items-center justify-center rounded-md bg-primary text-base font-semibold text-primary-foreground"
        >
          Start the conversation
        </a>
      </div>
    </div>
  );
}
