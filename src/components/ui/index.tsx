import Link from 'next/link';
import { AlertTriangle, CheckCircle2, CircleX, Info } from 'lucide-react';
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react';

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const base =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-center text-base font-bold leading-tight transition-colors disabled:opacity-55';
const variants = {
  primary: 'bg-signal text-signal-ink hover:bg-signal-hover',
  lime: 'bg-lime text-asphalt-deep hover:bg-[#d3ff85]',
  secondary: 'border border-line-strong bg-card text-ink hover:bg-sunken',
  asphalt: 'border border-paint-soft/60 text-paint hover:bg-white/10',
  danger: 'border border-stop bg-card text-stop hover:bg-stop-wash',
  quiet: 'text-signal hover:bg-signal-wash',
};
type Variant = keyof typeof variants;
type Size = 'md' | 'sm';
const sizes: Record<Size, string> = { md: '', sm: 'min-h-10 px-3.5 py-1.5 text-sm' };

export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={cx(base, variants[variant], sizes[size], className)} {...props} />;
}
export function ButtonLink({ variant = 'primary', size = 'md', className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={cx(base, variants[variant], sizes[size], className)} {...props} />;
}

const tones = {
  info: { box: 'bg-signal-wash', icon: <Info className="text-signal" /> },
  ok: { box: 'bg-free-wash', icon: <CheckCircle2 className="text-free" /> },
  warn: { box: 'bg-warn-wash', icon: <AlertTriangle className="text-warn" /> },
  stop: { box: 'bg-stop-wash', icon: <CircleX className="text-stop" /> },
};
export function Notice({ tone = 'info', title, children, role, className }: { tone?: keyof typeof tones; title?: string; children?: ReactNode; role?: 'status' | 'alert'; className?: string }) {
  const t = tones[tone];
  return (
    <div role={role} className={cx('flex gap-3 rounded-md p-4 text-sm text-ink [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0', t.box, className)}>
      {t.icon}
      <div className="min-w-0 space-y-2">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

const badgeTones = {
  free: 'bg-free-wash text-free',
  warn: 'bg-warn-wash text-warn',
  stop: 'bg-stop-wash text-stop',
  signal: 'bg-signal-wash text-signal',
  plain: 'bg-sunken text-soft',
};
export function Badge({ tone = 'plain', children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-bold [&>svg]:size-3.5', badgeTones[tone])}>{children}</span>;
}

export function Field({ label, hint, error, id, children, className }: { label: string; hint?: ReactNode; error?: string | null; id: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">{label}</label>
      {children}
      {hint && !error && <p id={id + '-ayuda'} className="mt-1.5 text-xs text-soft">{hint}</p>}
      {error && <p id={id + '-error'} role="alert" className="mt-1.5 text-sm font-semibold text-stop">{error}</p>}
    </div>
  );
}

export function Choices<T extends string>({ legend, name, value, options, onChange, hideLegend }: { legend: string; name: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; hideLegend?: boolean }) {
  return (
    <fieldset className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'mb-1.5 text-sm font-bold'}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="relative inline-flex min-h-11 cursor-pointer items-center rounded-md border border-line-strong bg-card px-3.5 text-sm font-semibold has-checked:border-signal has-checked:bg-signal has-checked:text-signal-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal">
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="absolute inset-0 cursor-pointer opacity-0" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PageTitle({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-black">{title}</h1>
        {children && <div className="mt-2 text-soft">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-line-strong px-5 py-10 text-center">
      <h2 className="text-xl">{title}</h2>
      {children && <p className="mx-auto mt-2 max-w-md text-soft">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
export const Loading = ({ label = 'Consultando lugares', className }: { label?: string; className?: string }) => (
  <div role="status" className={cx('grid min-h-40 place-items-center rounded-lg bg-sunken text-sm font-semibold text-soft', className)}>{label}</div>
);
