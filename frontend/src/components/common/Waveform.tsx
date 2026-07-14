import { cn } from '@/lib/utils';

const DELAYS = [0, 0.15, 0.3, 0.45, 0.6, 0.3, 0.15];

export function Waveform({ className, barClassName }: { className?: string; barClassName?: string }) {
  return (
    <div className={cn('waveform', className)}>
      {DELAYS.map((delay, i) => (
        <span key={i} className={cn('h-full', barClassName)} style={{ animationDelay: `${delay}s` }} />
      ))}
    </div>
  );
}
