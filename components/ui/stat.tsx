import type { ReactNode } from "react";

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="display num text-4xl">{value}</div>
      <div className="mt-1 font-medium">{label}</div>
      {note ? <div className="text-[15px] text-muted">{note}</div> : null}
    </div>
  );
}

export function Section({ id, title, aside, children }: { id?: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-h` : undefined} className="mt-16 scroll-mt-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={id ? `${id}-h` : undefined} className="display text-[34px]">
          {title}
        </h2>
        {aside ? <div className="text-muted">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Top of every inner page: title on the departure sheet. Content below goes in a `.wrap`. */
export function PageHeader({ title, nav, children }: { title: ReactNode; nav?: ReactNode; children?: ReactNode }) {
  return (
    <header className="sheet">
      <div className="wrap pt-8 pb-9">
        {nav ? <div className="mb-7">{nav}</div> : null}
        <h1 className="display text-[clamp(2.6rem,6.5vw,4.75rem)]">{title}</h1>
        {children ? <div className="mt-4 max-w-[68ch] text-lg">{children}</div> : null}
      </div>
    </header>
  );
}
