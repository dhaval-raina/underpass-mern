'use client';

import { useUnderpasses } from '@/hooks/use-underpasses';
import { UnderpassMap } from '@/components/map/underpass-map';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertCircle, MapPin, Wifi, WifiOff } from 'lucide-react';

export default function MapPage() {
  const { data: underpasses, isLoading, isError, refetch, isRefetching } = useUnderpasses();

  const totalUnderpasses = underpasses?.length || 0;
  const onlineCount = underpasses?.filter((u) => u.underpass_status === 1).length || 0;
  const withLocation = underpasses?.filter((u) => u.latitude && u.longitude).length || 0;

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

  const stats = [
    { title: 'Total Underpasses', value: totalUnderpasses, icon: MapPin, color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Online', value: onlineCount, icon: Wifi, color: 'text-green-600', bg: 'bg-green-100' },
    { title: 'Offline', value: totalUnderpasses - onlineCount, icon: WifiOff, color: 'text-red-600', bg: 'bg-red-100' },
    { title: 'With Location', value: withLocation, icon: MapPin, color: 'text-purple-600', bg: 'bg-purple-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Map View</h1>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isRefetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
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
          <CardTitle>Underpass Locations</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <UnderpassMap underpasses={underpasses || []} height="600px" />
        </CardContent>
      </Card>
    </div>
  );
}
