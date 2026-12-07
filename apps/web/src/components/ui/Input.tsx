import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const control =
  'w-full rounded-md border border-border bg-surface text-ink placeholder:text-faint ' +
  'transition-[border,box-shadow,background] duration-150 ease-[var(--ease-out)] outline-none ' +
  'focus:border-border-strong focus:ring-2 focus:ring-ring disabled:opacity-50 ' +
  'disabled:cursor-not-allowed';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, iconStart, iconEnd, invalid, ...props },
  ref,
) {
  if (iconStart || iconEnd) {
    return (
      <div className="relative flex items-center">
        {iconStart && (
          <span className="pointer-events-none absolute inline-flex text-faint start-3">
            {iconStart}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            control,
            'h-10 text-base',
            iconStart ? 'ps-10' : 'ps-3.5',
            iconEnd ? 'pe-10' : 'pe-3.5',
            invalid && 'border-danger focus:border-danger focus:ring-danger/30',
            className,
          )}
          {...props}
        />
        {iconEnd && (
          <span className="absolute inline-flex text-faint end-3">{iconEnd}</span>
        )}
      </div>
    );
  }
  return (
    <input
      ref={ref}
      className={cn(
        control,
        'h-10 px-3.5 text-base',
        invalid && 'border-danger focus:border-danger focus:ring-danger/30',
        className,
      )}
      {...props}
    />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  // Textareas hold free user text — prompts, notes, captions, client briefs.
  // Left alone, a Latin paragraph typed into the Arabic (RTL) layout inherits
  // the paragraph direction and its trailing punctuation lands at the wrong end
  // ("…photography." renders as ".…photography").
  //
  // `unicode-bidi: plaintext` rather than dir="auto": both fix the Latin case,
  // but dir="auto" falls back to LTR when the field is empty, which would left-
  // align an Arabic placeholder in the Arabic UI. plaintext falls back to the
  // inherited direction instead, and resolves per line, so a note that mixes an
  // Arabic line with a Latin one gets both right.
  return (
    <textarea
      ref={ref}
      className={cn(
        control,
        'min-h-24 resize-y px-3.5 py-3 text-base leading-relaxed [unicode-bidi:plaintext]',
        invalid && 'border-danger focus:border-danger focus:ring-danger/30',
        className,
      )}
      {...props}
    />
  );
});
