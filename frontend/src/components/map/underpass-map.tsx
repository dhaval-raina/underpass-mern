'use client';

import dynamic from 'next/dynamic';
import { Underpass } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

const MapContent = dynamic(() => import('@/components/map/map-content'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-xl" />,
});

interface UnderpassMapProps {
  underpasses: Underpass[];
  height?: string;
}

/**
 * Leaflet map wrapper that dynamically imports MapContent (with SSR disabled).
 * Shows a Skeleton placeholder while the map bundle loads.
 */
export function UnderpassMap({ underpasses, height = '400px' }: UnderpassMapProps) {
  return (
    <div className="relative overflow-hidden rounded-xl" style={{ height }}>
      <MapContent underpasses={underpasses} />
    </div>
  );
}
