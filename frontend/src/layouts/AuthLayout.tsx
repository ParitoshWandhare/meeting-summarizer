import { Outlet } from 'react-router-dom';
import { Waveform } from '@/components/common/Waveform';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Waveform barClassName="h-8" />
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Meeting<span className="text-transparent bg-clip-text bg-brand-gradient">Sync</span>
          </h1>
          <p className="text-sm text-muted-foreground">AI-powered meeting transcripts and summaries</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
