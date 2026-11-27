'use client';

import dynamic from 'next/dynamic';
import { Underpass } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

const MapContent = dynamic(() => import('@/components/map/map-content'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

interface UnderpassMapProps {
  underpasses: Underpass[];
  height?: string;
  /** Wrapper classes; defaults to a rounded frame. Pass 'rounded-none' when the map fills a card edge to edge. */
  className?: string;
}

/**
 * Leaflet map wrapper that dynamically imports MapContent (with SSR disabled).
 * Shows a Skeleton placeholder while the map bundle loads.
 */
export function UnderpassMap({ underpasses, height = '400px', className = 'rounded-xl' }: UnderpassMapProps) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ height }}>
      <MapContent underpasses={underpasses} />
    </div>
  );
}
