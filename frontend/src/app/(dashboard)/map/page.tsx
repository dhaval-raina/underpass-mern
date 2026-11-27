'use client';

import { useUnderpasses } from '@/hooks/use-underpasses';
import { UnderpassMap } from '@/components/map/underpass-map';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function MapPage() {
  const { data: underpasses, isLoading, isError, refetch, isRefetching } = useUnderpasses();

  const totalUnderpasses = underpasses?.length || 0;
  const onlineCount = underpasses?.filter((u) => u.underpass_status === 1).length || 0;
  const withLocation = underpasses?.filter((u) => u.latitude && u.longitude).length || 0;

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <AlertCircle className="size-6 text-destructive" strokeWidth={1.5} />
        <div className="space-y-1">
          <p className="text-base font-medium text-foreground">Couldn&apos;t load underpasses</p>
          <p className="text-sm text-muted-foreground">Check the connection and try again</p>
        </div>
        <Button onClick={() => refetch()} variant="outline" disabled={isRefetching} className="mt-2">
          <RefreshCw className={cn(isRefetching && 'animate-spin')} strokeWidth={1.5} />
          Retry
        </Button>
      </div>
    );
  }

  const stats = [
    { label: 'Underpasses', value: totalUnderpasses, note: 'total' },
    { label: 'Online', value: onlineCount, note: `of ${totalUnderpasses}` },
    { label: 'Offline', value: totalUnderpasses - onlineCount, note: `of ${totalUnderpasses}` },
    { label: 'With location', value: withLocation, note: `of ${totalUnderpasses}` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-medium leading-tight text-foreground">Map</h1>
        <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
          <RefreshCw className={cn(isRefetching && 'animate-spin')} strokeWidth={1.5} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="space-y-3">
              <div className="text-sm text-subtle-foreground">{stat.label}</div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-medium leading-none tabular-nums text-foreground">{stat.value}</span>
                  <span className="font-mono text-xs text-muted-foreground">{stat.note}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="gap-0 py-0">
        <CardHeader className="flex h-14 flex-row items-center justify-between border-b border-border py-0 [.border-b]:pb-0">
          <CardTitle className="text-sm font-medium">Locations</CardTitle>
          <div className="hidden items-center gap-4 text-xs text-subtle-foreground sm:flex">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand" />Open</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-destructive" />Closed</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full ring-1 ring-muted-foreground ring-inset" />Offline</span>
          </div>
        </CardHeader>
        <UnderpassMap underpasses={underpasses || []} height="600px" className="rounded-none" />
      </Card>
    </div>
  );
}
