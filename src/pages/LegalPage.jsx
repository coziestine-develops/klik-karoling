/**
 * Shared layout for the privacy and terms pages.
 * card:      wraps the whole page in a card when true.
 * titleSize: Tailwind font-size classes for the page title.
 * textSize:  Tailwind font-size classes for the body text.
 */
export default function LegalPage({
  title,
  children,
  card = false,
  titleSize = 'text-4xl sm:text-5xl lg:text-6xl',
  textSize = 'text-[16px]',
}) {
  // Text colors depend on the background: light text on the dark card, dark text on the cream page.
  const titleColor = card ? 'text-cream' : 'text-forest';
  const bodyColor = card ? 'text-cream/75 [&_h2]:text-cream' : 'text-ink/80';

  const content = (
    <>
      {/* Header */}
      <div className="relative">
        <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-forest/30 bg-forest/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-forest">
          <span className="h-2 w-2 rounded-full bg-forest" />
          Rights and Responsibilities
        </span>

        <h1
          className={`font-extrabold tracking-tight ${titleColor} ${titleSize}`}
        >
          {title}
        </h1>

        <div className="mt-6 flex items-center gap-2">
          <div className="h-1 w-14 rounded-full bg-forest" />
          <div className="h-1 w-5 rounded-full bg-forest/40" />
          <div className="h-1 w-2 rounded-full bg-forest/20" />
        </div>
      </div>

      {/* Body */}
      <div
        className={`legal mt-10 space-y-5 leading-relaxed ${bodyColor} ${textSize}`}
      >
        {children}
      </div>
    </>
  );

  return (
    <section className="container-page max-w-4xl py-14 md:py-20">
      {card ? (
        <div className="group relative">
          {/* Outer glow */}
          <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-br from-christmas/20 via-forest/40 to-forest-night opacity-60 blur-xl transition duration-500 group-hover:opacity-90" />

          {/* Main card */}
          <div className="relative overflow-hidden rounded-3xl border border-cream/10 bg-forest-night p-7 shadow-2xl shadow-black/30 sm:p-10 md:p-12">

            {/* Background decoration */}
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-forest/60 blur-[100px]" />

            <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-gold/10 blur-[100px]" />

            {/* Decorative corner */}
            <div className="pointer-events-none absolute right-8 top-8 h-20 w-20 rounded-tr-2xl border-r border-t border-gold/20" />

            {/* Content */}
            <div className="relative z-10">
              {content}
            </div>

            {/* Footer */}
            <div className="relative z-10 mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-cream/10 pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cream/40">
                Protektado · Transparent · Mapagkakatiwalaan
              </p>

              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                <span className="text-xs font-medium text-gold/80">
                  Ating Pangako
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        content
      )}
    </section>
  );
}