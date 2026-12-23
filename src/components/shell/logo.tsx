import Link from 'next/link';

export function Logo({ suffix }: { suffix?: string }) {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-2xl font-black tracking-tight text-paint">
      <svg viewBox="0 0 40 40" className="size-8 fill-lime" aria-hidden="true">
        <path d="M6 12Q6 3 15 3H26C41 3 42 25 26 25H18L10 36Q8 39 6 36ZM15 11V18H26C31 18 31 11 26 11Z" fillRule="evenodd" />
        <path d="M20 29H33L28 36H15Z" />
      </svg>
      <span className="pt-1">Cupo{suffix && <span className="ml-2 text-base font-semibold sm:text-lg text-paint-soft">{suffix}</span>}</span>
    </Link>
  );
}
