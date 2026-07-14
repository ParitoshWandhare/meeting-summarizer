import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Waveform } from '@/components/common/Waveform';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <Waveform barClassName="h-10 opacity-40" />
      <h1 className="font-display text-3xl font-bold">404</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        This page doesn&apos;t exist. It may have been moved or deleted.
      </p>
      <Link to="/dashboard">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
