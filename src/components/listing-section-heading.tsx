export function ListingSectionHeading({
  id,
  eyebrow,
  title,
  description,
  tone = "light",
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  tone?: "light" | "dark";
}) {
  const eyebrowClass = tone === "dark" ? "text-white/70" : "text-primary";
  const titleClass = tone === "dark" ? "!text-white" : "!text-black";
  const descriptionClass = tone === "dark" ? "text-white/80" : "text-neutral-600";

  return (
    <div className="mx-auto max-w-3xl text-center">
      {eyebrow ? (
        <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${eyebrowClass}`}>{eyebrow}</p>
      ) : null}
      <h2
        id={id}
        className={`mt-2 text-3xl font-black tracking-tight md:text-5xl ${titleClass}`}
      >
        {title}
      </h2>
      {description ? (
        <p className={`mt-3 text-base leading-7 md:text-lg ${descriptionClass}`}>{description}</p>
      ) : null}
    </div>
  );
}
