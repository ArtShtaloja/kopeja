import { forwardRef, type ComponentProps } from 'react';
import { Input } from '@/components/ui/input';

/** Text input for euro amounts ("1250" or "1250,50"). */
export const MoneyInput = forwardRef<HTMLInputElement, ComponentProps<typeof Input>>(function MoneyInput(props, ref) {
  return (
    <div className="relative">
      <Input ref={ref} inputMode="decimal" autoComplete="off" placeholder="0,00" className="pr-10" {...props} />
      <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm font-semibold text-muted-foreground">
        €
      </span>
    </div>
  );
});
