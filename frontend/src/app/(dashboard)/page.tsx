'use client';

import { useUnderpasses } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/tables/data-table';
import { columns } from '@/components/tables/underpass-columns';
import { TrafficCone, Wifi, WifiOff, BarChart3, RefreshCw, AlertCircle } from 'lucide-react';

export default function DashboardPage() {
  const { data: underpasses, isLoading, isError, refetch, isRefetching } = useUnderpasses();

  const totalUnderpasses = underpasses?.length || 0;
  const onlineCount = underpasses?.filter((u) => u.underpass_status === 1).length || 0;
  const blockedCount = underpasses?.filter(
    (u) => u.barrier_status_display?.toLowerCase() === 'closed'
  ).length || 0;

  const stats = [
    {
      title: 'Total Underpasses',
      value: totalUnderpasses,
      icon: TrafficCone,
      color: 'text-blue-600',
      bg: 'bg-blue-100',
    },
    {
      title: 'Online',
      value: onlineCount,
      icon: Wifi,
      color: 'text-green-600',
      bg: 'bg-green-100',
    },
    {
      title: 'Offline',
      value: totalUnderpasses - onlineCount,
      icon: WifiOff,
      color: 'text-red-600',
      bg: 'bg-red-100',
    },
    {
      title: 'Barrier Closed',
      value: blockedCount,
      icon: BarChart3,
      color: 'text-orange-600',
      bg: 'bg-orange-100',
    },
  ];

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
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
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isRefetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-md ${stat.bg}`}>
                  <Icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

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
