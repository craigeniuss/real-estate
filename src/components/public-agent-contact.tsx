import Image from "next/image";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import {
  LISTING_AGENT_NAME,
  LISTING_BROKERAGE,
  LISTING_CALL_LABEL,
  LISTING_CALL_TEL,
  resolveAgentBio,
} from "@/lib/listing-contact";

function photoUnoptimized(url: string) {
  return url.startsWith("data:") || url.startsWith("http://");
}

export function PublicAgentContact({
  photoUrl,
  email,
  bio,
}: {
  photoUrl: string | null;
  email: string | null;
  bio?: string | null;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-center shadow-sm md:p-8 md:text-left">
      <div className="flex flex-col items-center gap-5 md:flex-row md:items-start">
        {photoUrl ? (
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full bg-neutral-200 md:h-32 md:w-32">
            <Image
              src={photoUrl}
              alt={`${LISTING_AGENT_NAME}, listing agent`}
              fill
              loading="lazy"
              sizes="128px"
              className="object-cover object-top"
              unoptimized={photoUnoptimized(photoUrl)}
            />
          </div>
        ) : (
          <div
            className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-neutral-300 bg-white text-primary md:h-32 md:w-32"
            role="img"
            aria-label="Photo placeholder for Craig Collette"
          >
            <span className="text-center text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Photo
              <br />
              coming soon
            </span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Listing agent</p>
          <h3 className="mt-1 text-2xl font-black text-black md:text-3xl">{LISTING_AGENT_NAME}</h3>
          <p className="mt-2 text-base leading-7 text-neutral-700">{resolveAgentBio(bio)}</p>
          <p className="mt-3 text-sm font-medium text-neutral-500">{LISTING_BROKERAGE}</p>
          <p className="mt-3 text-sm leading-6 text-neutral-700">
            Considering a move?{" "}
            <Link href="/recruiting" className="font-semibold text-primary underline">
              See why agents join this brokerage
            </Link>
            .
          </p>
          <div className="mt-5 grid gap-3">
            <a
              href={`tel:${LISTING_CALL_TEL}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-4 text-base font-semibold text-primary-foreground hover:bg-primary-hover md:justify-start"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              Call {LISTING_CALL_LABEL}
            </a>
            {email ? (
              <a
                href={`mailto:${email}`}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-primary bg-white px-4 text-base font-semibold text-primary hover:bg-primary/5 md:justify-start"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {email}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
