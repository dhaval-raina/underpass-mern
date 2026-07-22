'use client';

import { useUnderpasses, useZones } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/tables/data-table';
import { columns } from '@/components/tables/underpass-columns';
import { UnderpassMap } from '@/components/map/underpass-map';
import {
  TrafficCone, Wifi, WifiOff, BarChart3, RefreshCw, AlertCircle,
  ArrowRight, Layers, ChevronDown,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { isUnderpassClosed } from '@/lib/barrier';

export default function DashboardPage() {
  const { data: underpasses, isLoading, isError, refetch, isRefetching } = useUnderpasses();
  const { data: zones } = useZones();
  const [showAllZones, setShowAllZones] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (underpasses !== undefined) {
      setInitialLoading(false);
    }
  }, [underpasses]);

  const totalUnderpasses = underpasses?.length || 0;
  const onlineCount = underpasses?.filter((u) => u.underpass_status === 1).length || 0;
  const offlineCount = totalUnderpasses - onlineCount;
  const blockedCount = underpasses?.filter(
    (u) => isUnderpassClosed(u.barrier_status, u.slaves)
  ).length || 0;
  const openCount = totalUnderpasses - blockedCount;

  const stats = [
    {
      title: 'Total Underpass devices',
      value: totalUnderpasses,
      icon: TrafficCone,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-500/10 border border-indigo-500/20',
    },
    {
      title: 'Open Underpass devices',
      value: openCount,
      icon: Wifi,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-500/10 border border-emerald-500/20',
    },
    {
      title: 'Closed Underpass devices',
      value: blockedCount,
      icon: WifiOff,
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-500/10 border border-rose-500/20',
    },
    {
      title: 'Underpass devices (Online/Offline)',
      value: (
        <div className="flex flex-col gap-1 text-sm mt-1 w-full">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-medium">Online:</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full text-xs">{onlineCount}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground font-medium">Offline:</span>
            <span className="text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-full text-xs">{offlineCount}</span>
          </div>
        </div>
      ),
      icon: BarChart3,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-500/10 border border-amber-500/20',
    },
  ];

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
  }).filter((z) => z.total > 0);

  const displayedZones = showAllZones ? zoneStats : zoneStats.slice(0, 4);

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <AlertCircle className="h-12 w-12 text-destructive animate-bounce" />
        <p className="text-lg font-medium text-destructive">Failed to load underpasses</p>
        <p className="text-sm text-muted-foreground">Please check your connection and try again</p>
        <Button onClick={() => refetch()} variant="outline" disabled={isRefetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Real-time status monitoring & control system</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isRefetching} className="shadow-xs">
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          Refresh Data
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-xs border-border/80 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-2 bg-muted/30">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Underpass Map View
            </CardTitle>
            <Link href="/map">
              <Button variant="ghost" size="sm" className="gap-1 text-xs text-primary hover:text-primary/80">
                Full Map <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <UnderpassMap underpasses={underpasses || []} height="300px" />
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3 content-start">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.title} className="card-hover-effect border-border/80 shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground leading-snug">
                    {stat.title}
                  </CardTitle>
                  <div className={`p-2 rounded-lg ${stat.bg} shrink-0`}>
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0">
                  {initialLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : typeof stat.value === 'object' ? (
                    stat.value
                  ) : (
                    <div className="text-2xl font-extrabold tracking-tight">{stat.value}</div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {(zoneStats.length > 0 || initialLoading) && (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Layers className="h-4 w-4" />
            Zone Overview
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {initialLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <Card key={'zone-skel-' + i}>
                    <CardHeader className="pb-2">
                      <Skeleton className="h-4 w-24" />
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                    </CardContent>
                  </Card>
                ))
              : displayedZones.map((zone) => (
                  <Card
                    key={zone.id}
                    className={zone.closed > 0 ? 'border-red-300 dark:border-red-800' : ''}
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium">{zone.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Total</span>
                        <span className="font-semibold">{zone.total}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-green-600 dark:text-green-400">Open</span>
                        <span className="font-semibold text-green-600 dark:text-green-400">{zone.open}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className={zone.closed > 0 ? 'text-red-600 dark:text-red-400 font-medium' : 'text-muted-foreground'}>
                          Closed
                        </span>
                        <span className={`font-semibold ${zone.closed > 0 ? 'text-red-600 dark:text-red-400' : ''}`}>
                          {zone.closed}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
          </div>
          {!initialLoading && zoneStats.length > 4 && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-muted-foreground"
              onClick={() => setShowAllZones(!showAllZones)}
            >
              {showAllZones ? 'Show Less' : `Show All (${zoneStats.length} zones)`}
              <ChevronDown className={`h-3 w-3 transition-transform ${showAllZones ? 'rotate-180' : ''}`} />
            </Button>
          )}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Underpasses</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={underpasses || []} loading={isLoading} />
        </CardContent>
      </Card>
    </div>
  );
}
