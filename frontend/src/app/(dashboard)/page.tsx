'use client';

import { useUnderpasses, useZones } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { DataTable } from '@/components/tables/data-table';
import { columns } from '@/components/tables/underpass-columns';
import { UnderpassMap } from '@/components/map/underpass-map';
import { RefreshCw, AlertCircle, ArrowRight, ChevronDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { useState } from 'react';
import { format } from 'date-fns';
import { isUnderpassClosed } from '@/lib/barrier';
import { cn } from '@/lib/utils';

const ZONES_SHOWN = 6;

interface Stat {
  label: string;
  value: number;
  note: string;
  /** Marks the one figure that needs attention (closed barriers). */
  alert?: boolean;
}

export default function DashboardPage() {
  const { data: underpasses, isLoading, isError, refetch, isRefetching, dataUpdatedAt } = useUnderpasses();
  const { data: zones } = useZones();
  const [showAllZones, setShowAllZones] = useState(false);
  // True until the first response arrives; react-query keeps data across refetches
  const initialLoading = underpasses === undefined;

  const totalUnderpasses = underpasses?.length || 0;
  const onlineCount = underpasses?.filter((u) => u.underpass_status === 1).length || 0;
  const offlineCount = totalUnderpasses - onlineCount;
  const blockedCount = underpasses?.filter(
    (u) => isUnderpassClosed(u.barrier_status, u.slaves)
  ).length || 0;
  const openCount = totalUnderpasses - blockedCount;

  const zoneStats = (zones || []).map((zone) => {
    const zoneUnderpasses = (underpasses || []).filter(
      (u) => u.zones_id && (u.zones_id as any)._id === zone.id
    );
    const total = zoneUnderpasses.length;
    const closed = zoneUnderpasses.filter(
      (u) => isUnderpassClosed(u.barrier_status, u.slaves)
    ).length;
    const open = total - closed;
    return { ...zone, total, open, closed };
  })
    .filter((z) => z.total > 0)
    // Zones with closed barriers first, then by size
    .sort((a, b) => b.closed - a.closed || b.total - a.total);

  const displayedZones = showAllZones ? zoneStats : zoneStats.slice(0, ZONES_SHOWN);

  const stats: Stat[] = [
    { label: 'Underpasses', value: totalUnderpasses, note: `${zoneStats.length} zones` },
    { label: 'Barriers open', value: openCount, note: `of ${totalUnderpasses}` },
    { label: 'Barriers closed', value: blockedCount, note: `of ${totalUnderpasses}`, alert: blockedCount > 0 },
    { label: 'Devices online', value: onlineCount, note: `${offlineCount} offline` },
  ];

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

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-medium leading-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-subtle-foreground">Barrier and water level status for every underpass</p>
        </div>
        <div className="flex items-center gap-3">
          {dataUpdatedAt > 0 && (
            <span className="font-mono text-xs text-muted-foreground">
              Updated {format(new Date(dataUpdatedAt), 'HH:mm:ss')}
            </span>
          )}
          <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
            <RefreshCw className={cn(isRefetching && 'animate-spin')} strokeWidth={1.5} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="gap-3">
            <CardContent className="space-y-3">
              <div className="text-sm text-subtle-foreground">{stat.label}</div>
              {initialLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span
                    className={cn(
                      'text-3xl font-medium leading-none tabular-nums',
                      stat.alert ? 'text-destructive' : 'text-foreground'
                    )}
                  >
                    {stat.value}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{stat.note}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Map + zones */}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card className="gap-0 py-0 lg:col-span-2">
          <CardHeader className="flex h-14 flex-row items-center justify-between border-b border-border py-0 [.border-b]:pb-0">
            <CardTitle className="text-sm font-medium">Map</CardTitle>
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-4 text-xs text-subtle-foreground sm:flex">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand" />Open</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-destructive" />Closed</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full ring-1 ring-muted-foreground ring-inset" />Offline</span>
              </div>
              <Link href="/map" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-mr-2 text-subtle-foreground')}>
                Full map <ArrowRight strokeWidth={1.5} />
              </Link>
            </div>
          </CardHeader>
          <UnderpassMap underpasses={underpasses || []} height="360px" className="rounded-none" />
        </Card>

        <Card className="gap-0 py-0">
          <CardHeader className="flex h-14 flex-row items-center justify-between border-b border-border py-0 [.border-b]:pb-0">
            <CardTitle className="text-sm font-medium">Zones</CardTitle>
            <span className="font-mono text-xs text-muted-foreground">by closed barriers</span>
          </CardHeader>
          <CardContent className="py-2">
            {initialLoading ? (
              <div className="space-y-4 py-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={'zone-skel-' + i} className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-1.5 w-full" />
                  </div>
                ))}
              </div>
            ) : zoneStats.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No underpasses assigned to a zone</p>
            ) : (
              <ul className="divide-y divide-border">
                {displayedZones.map((zone) => (
                  <li key={zone.id} className="space-y-2 py-3">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-foreground">{zone.name}</span>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                        {zone.open} open
                        <span className="mx-1.5 text-border">/</span>
                        <span className={zone.closed > 0 ? 'text-destructive' : undefined}>{zone.closed} closed</span>
                      </span>
                    </div>
                    <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                      <div className="rounded-full bg-foreground/15" style={{ flexGrow: zone.open }} />
                      {zone.closed > 0 && <div className="rounded-full bg-destructive" style={{ flexGrow: zone.closed }} />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {!initialLoading && zoneStats.length > ZONES_SHOWN && (
              <Button
                variant="ghost"
                size="sm"
                className="-ml-2 mb-2 text-subtle-foreground"
                onClick={() => setShowAllZones(!showAllZones)}
              >
                {showAllZones ? 'Show fewer' : `Show all ${zoneStats.length} zones`}
                <ChevronDown className={cn('transition-transform duration-200 ease-ui', showAllZones && 'rotate-180')} strokeWidth={1.5} />
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="flex flex-row items-baseline justify-between">
          <CardTitle className="text-base font-medium">All underpasses</CardTitle>
          {!initialLoading && (
            <span className="font-mono text-xs text-muted-foreground">{totalUnderpasses} total</span>
          )}
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={underpasses || []} loading={isLoading} />
        </CardContent>
      </Card>
    </div>
  );
}
