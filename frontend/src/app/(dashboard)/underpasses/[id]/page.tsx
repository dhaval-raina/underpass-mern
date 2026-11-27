'use client';

import { useParams } from 'next/navigation';
import { useState, useRef } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  useUnderpass,
  useUnderpassHistory,
  useChangeBarrier,
  useUnderpassChartData,
  useUploadOta,
  useResetOta,
  useCalibrate,
  useLidarCalibrate,
} from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/tables/data-table';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DepthStaff, WaterLevelChart, toNumber } from '@/components/charts/water-level';
import { toast } from 'sonner';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { UnderpassHistory } from '@/types';
import { format, subDays, addDays, parse } from 'date-fns';
import { isUnderpassClosed, isStatusClosed } from '@/lib/barrier';
import VideoPlayer from '@/components/video/video-player';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/** One display format for timestamps on this page. */
const DATE_TIME = 'dd-MM-yyyy hh:mm:ss a';

const historyColumns: ColumnDef<UnderpassHistory>[] = [
  {
    accessorKey: 'created_at',
    header: 'Timestamp',
    cell: ({ row }) => <span className="font-mono text-xs">{format(new Date(row.original.created_at), DATE_TIME)}</span>,
  },
  {
    accessorKey: 'percentage',
    header: 'Water level',
    cell: ({ row }) => (
      <span>{row.original.percentage != null ? `${row.original.percentage}%` : '-'}</span>
    ),
  },
  {
    accessorKey: 'barrier_status',
    header: 'Barrier',
  },
  {
    accessorKey: 'lidar_distance',
    header: 'LiDAR',
    cell: ({ row }) => (
      <span>{row.original.lidar_distance != null ? `${row.original.lidar_distance}cm` : '-'}</span>
    ),
  },
  {
    accessorKey: 'submersible_value',
    header: 'Submersible',
    cell: ({ row }) => row.original.submersible_value ?? '-',
  },
  {
    accessorKey: 'water_level',
    header: 'Water level (calc)',
    cell: ({ row }) => (
      <span>{row.original.water_level != null ? `${row.original.water_level}cm` : '-'}</span>
    ),
  },
  {
    accessorKey: 'version',
    header: 'Version',
  },
];

export default function UnderpassDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  
  const { data: underpass, isLoading, isError, refetch } = useUnderpass(id);
  const changeBarrier = useChangeBarrier();
  const [confirmAction, setConfirmAction] = useState<'up' | 'down' | null>(null);

  // Tab State
  const [activeTab, setActiveTab] = useState<'chart' | 'history' | 'custom-chart' | 'ota' | 'calibrate' | 'video'>('chart');

  // Tab 1: Chart States
  const [chartDate, setChartDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const dailyChartQuery = useUnderpassChartData(
    id,
    `${chartDate}T00:00:00`,
    `${chartDate}T23:59:59`
  );

  // Tab 2: History States
  const [historyPage, setHistoryPage] = useState(1);
  const [historyStartDate, setHistoryStartDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [historyStartTime, setHistoryStartTime] = useState('00:00');
  const [historyEndDate, setHistoryEndDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [historyEndTime, setHistoryEndTime] = useState('23:59');

  const [historyQueryParams, setHistoryQueryParams] = useState({
    startDate: `${format(new Date(), 'yyyy-MM-dd')}T00:00:00`,
    endDate: `${format(new Date(), 'yyyy-MM-dd')}T23:59:59`,
  });

  const historyQuery = useUnderpassHistory(
    id,
    historyPage,
    10,
    historyQueryParams.startDate,
    historyQueryParams.endDate
  );

  // Tab 3: Custom Chart States
  const [customStartDate, setCustomStartDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [customStartTime, setCustomStartTime] = useState('00:00');
  const [customEndDate, setCustomEndDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [customEndTime, setCustomEndTime] = useState('23:59');

  const [customQueryParams, setCustomQueryParams] = useState({
    startDate: `${format(new Date(), 'yyyy-MM-dd')}T00:00:00`,
    endDate: `${format(new Date(), 'yyyy-MM-dd')}T23:59:59`,
  });

  const customChartQuery = useUnderpassChartData(
    id,
    customQueryParams.startDate,
    customQueryParams.endDate
  );

  // Tab 4: OTA Mutations
  const uploadOta = useUploadOta();
  const resetOta = useResetOta();
  const otaFileInput = useRef<HTMLInputElement>(null);

  // Tab 5: Calibrate Mutations
  const calibrate = useCalibrate();
  const lidarCalibrate = useLidarCalibrate();

  // Tab 6: Video Streaming — handled by VideoPlayer component

  const handleBarrierAction = async (action: 'up' | 'down') => {
    try {
      await changeBarrier.mutateAsync({
        underpass_id: Number(underpass?._id),
        device_id: Number(underpass?.device_id),
        action,
      });
      toast.success(`Barrier ${action === 'up' ? 'opened' : 'closed'} command sent`);
      refetch();
    } catch {
      toast.error('Failed to send barrier command');
    } finally {
      setConfirmAction(null);
    }
  };

  // Tab 1 navigation
  const goToPreviousDay = () => {
    const current = parse(chartDate, 'yyyy-MM-dd', new Date());
    setChartDate(format(subDays(current, 1), 'yyyy-MM-dd'));
  };

  const goToNextDay = () => {
    const current = parse(chartDate, 'yyyy-MM-dd', new Date());
    const next = addDays(current, 1);
    const today = new Date();
    if (next <= today) {
      setChartDate(format(next, 'yyyy-MM-dd'));
    }
  };

  const setTodayDate = () => {
    setChartDate(format(new Date(), 'yyyy-MM-dd'));
  };

  // Tab 2 filtering & CSV Export
  const applyHistoryFilter = () => {
    setHistoryQueryParams({
      startDate: `${historyStartDate}T${historyStartTime}:00`,
      endDate: `${historyEndDate}T${historyEndTime}:59`,
    });
    setHistoryPage(1);
  };

  const exportHistoryCSV = () => {
    if (!historyQuery.data?.data || historyQuery.data.data.length === 0) {
      toast.error('No history records to export');
      return;
    }
    const headers = [
      'ID',
      'Water Level %',
      'Barrier Status',
      'LiDAR Distance',
      'Submersible Value',
      'Water Status',
      'Version',
      'Timestamp',
    ];
    const rows = historyQuery.data.data.map((h) => [
      h.id,
      h.percentage != null ? `${h.percentage}%` : '',
      h.barrier_status || '',
      h.lidar_distance != null ? `${h.lidar_distance}cm` : '',
      h.submersible_value ?? '',
      h.water_status || '',
      h.version ?? '',
      format(new Date(h.created_at), 'dd-MM-yyyy hh:mm:ss a'),
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `underpass_${underpass?.underpass_name || id}_history.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('History exported as CSV');
  };

  // Tab 3 Filter
  const applyCustomChartFilter = () => {
    setCustomQueryParams({
      startDate: `${customStartDate}T${customStartTime}:00`,
      endDate: `${customEndDate}T${customEndTime}:59`,
    });
  };

  // Tab 4 upload handler
  const handleOtaUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otaFileInput.current?.files?.[0]) {
      toast.error('Please select a file');
      return;
    }
    const formData = new FormData();
    formData.append('file', otaFileInput.current.files[0]);
    formData.append('device_id', String(underpass?.device_id || ''));

    try {
      await uploadOta.mutateAsync(formData);
      toast.success('OTA file uploaded');
      refetch();
    } catch {
      toast.error('Failed to upload OTA file');
    }
  };

  const handleOtaReset = async () => {
    try {
      await resetOta.mutateAsync(Number(id));
      toast.success('OTA status reset');
      refetch();
    } catch {
      toast.error('Failed to reset OTA status');
    }
  };

  // Tab 5 calibration handlers
  const handleCalibrateAction = async (action: 'set' | 'reset') => {
    try {
      await calibrate.mutateAsync({ underpass_id: Number(id), action });
      toast.success(`Submersible calibration ${action === 'set' ? 'enabled' : 'disabled'}`);
      refetch();
    } catch {
      toast.error('Failed to update submersible calibration');
    }
  };

  const handleLidarCalibrateAction = async (action: 'set' | 'reset') => {
    try {
      await lidarCalibrate.mutateAsync({ underpass_id: Number(id), action });
      toast.success(`LiDAR calibration ${action === 'set' ? 'enabled' : 'disabled'}`);
      refetch();
    } catch {
      toast.error('Failed to update LiDAR calibration');
    }
  };

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-lg font-medium text-destructive">Failed to load underpass details</p>
        <Button onClick={() => refetch()} variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  if (isLoading || !underpass) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const barrierClosed = isUnderpassClosed(underpass.barrier_status, underpass.slaves);

  // Line chart formatting helper
  const formatChartData = (data: any[]) => {
    return (data || []).map((d) => ({
      time: format(new Date(d.time), 'HH:mm'),
      waterLevel: d.avg_percentage ?? null,
      lidar: d.lidar_distance ?? null,
      submersible: d.submersible_value ?? null,
    }));
  };

  const isTodayActive = chartDate === format(new Date(), 'yyyy-MM-dd');

  // Water depth figures, same derivation as before: current depth = height - LiDAR distance, floored at 0
  const depthCm = toNumber(underpass.height);
  const closingCm = toNumber(underpass.closing_height);
  const currentCm = Math.max(0, Math.ceil(Number(underpass.height || 0) - Number(underpass.lidar_distance || 0)));
  const online = underpass.underpass_status === 1;
  const lastReading = historyQuery.data?.data?.[0]
    ? format(new Date(historyQuery.data.data[0].created_at), DATE_TIME)
    : 'N/A';

  // Status rows: one per slave barrier side, or the single barrier + public access
  const statusRows: { label: string; value: string; meta?: string; alert?: boolean }[] = [];
  if (underpass.slaves && Array.isArray(underpass.slaves) && underpass.slaves.length > 0) {
    underpass.slaves.forEach((slave: any) => {
      const slaveAddr = slave.slave_addr ?? '';
      const leftStatus = slave.left_status ?? 0;
      const rightStatus = slave.right_status ?? 0;
      const wifi = (slave.wifi_status ?? 0) === 1 ? 'Wi-Fi on' : 'Wi-Fi off';
      if (leftStatus !== 111) {
        const closed = isStatusClosed(leftStatus);
        statusRows.push({ label: `Slave ${slaveAddr} left`, value: closed ? 'Closed' : 'Open', meta: wifi, alert: closed });
      }
      if (rightStatus !== 111) {
        const closed = isStatusClosed(rightStatus);
        statusRows.push({ label: `Slave ${slaveAddr} right`, value: closed ? 'Closed' : 'Open', meta: wifi, alert: closed });
      }
    });
  } else {
    statusRows.push({ label: 'Barrier', value: barrierClosed ? 'Closed' : 'Open', alert: barrierClosed });
    statusRows.push({ label: 'Public access', value: barrierClosed ? 'No' : 'Yes' });
  }

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: 'chart', label: 'Chart' },
    { id: 'history', label: 'History' },
    { id: 'custom-chart', label: 'Custom chart' },
    ...(user && user.role === 'SuperAdmin'
      ? ([
          { id: 'ota', label: 'OTA' },
          { id: 'calibrate', label: 'Calibrate' },
        ] as const)
      : []),
    { id: 'video', label: 'Video' },
  ];

  return (
    <motion.div
      className="space-y-8"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link
          href="/"
          aria-label="Back to dashboard"
          className={cn(buttonVariants({ variant: 'outline', size: 'icon' }), 'mt-1 text-subtle-foreground')}
        >
          <ArrowLeft strokeWidth={1.5} />
        </Link>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="truncate text-3xl font-medium leading-tight text-foreground">
              {underpass.underpass_name || 'Unnamed'}
            </h1>
            <span className={cn('inline-flex items-center gap-2 text-sm', barrierClosed ? 'font-medium text-destructive' : 'text-subtle-foreground')}>
              <span className={cn('size-2 rounded-full', barrierClosed ? 'bg-destructive' : 'bg-brand')} />
              {barrierClosed ? 'Barrier closed' : 'Barrier open'}
            </span>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            Device {underpass.device_id || '-'}
            {underpass.mac_id && <> · MAC {underpass.mac_id}</>}
          </p>
        </div>
      </div>

      {/* Water level + barrier */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-baseline justify-between">
            <CardTitle className="text-base font-medium">Water level</CardTitle>
            <span className="font-mono text-xs text-muted-foreground">Last reading {lastReading}</span>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-center py-2 sm:justify-start sm:pl-4">
              <DepthStaff depthCm={depthCm} closingCm={closingCm} currentCm={currentCm} percentage={underpass.percentage} />
            </div>
            <dl className="grid grid-cols-3 divide-x divide-border border-t border-border pt-4">
              {[
                { label: 'Underpass depth', value: underpass.height },
                { label: 'Closing depth', value: underpass.closing_height },
                { label: 'LiDAR distance', value: underpass.lidar_distance },
              ].map((item, i) => (
                <div key={item.label} className={cn('space-y-1', i > 0 && 'pl-4')}>
                  <dt className="text-xs text-muted-foreground">{item.label}</dt>
                  <dd className="text-lg font-medium tabular-nums text-foreground">
                    {item.value != null && item.value !== '' ? (
                      <>
                        {item.value}
                        <span className="ml-1 text-xs text-muted-foreground">cm</span>
                      </>
                    ) : (
                      '-'
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          {/* Manual barrier control */}
          {user && (user.role === 'SuperAdmin' || user.role === 'Underpass') && (
            <Card>
              <CardHeader className="flex flex-row items-baseline justify-between">
                <CardTitle className="text-base font-medium">Barrier control</CardTitle>
                <span className="text-xs text-muted-foreground">Asks for confirmation</span>
              </CardHeader>
              <CardContent className="flex gap-3">
                <Button
                  onClick={() => setConfirmAction('up')}
                  disabled={changeBarrier.isPending}
                  size="lg"
                  className="flex-1 bg-brand text-brand-foreground hover:bg-brand/90"
                >
                  <ArrowUp strokeWidth={1.5} /> Barrier up
                </Button>
                <Button
                  onClick={() => setConfirmAction('down')}
                  disabled={changeBarrier.isPending}
                  variant="destructive"
                  size="lg"
                  className="flex-1"
                >
                  <ArrowDown strokeWidth={1.5} /> Barrier down
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-medium">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y divide-border">
                {statusRows.map((row) => (
                  <div key={row.label} className="flex h-11 items-center justify-between gap-4 text-sm">
                    <dt className="text-subtle-foreground">{row.label}</dt>
                    <dd className="flex items-center gap-3">
                      {row.meta && <span className="font-mono text-xs text-muted-foreground">{row.meta}</span>}
                      <span className={row.alert ? 'font-medium text-destructive' : 'text-foreground'}>{row.value}</span>
                    </dd>
                  </div>
                ))}
                <div className="flex h-11 items-center justify-between gap-4 text-sm">
                  <dt className="text-subtle-foreground">Device</dt>
                  <dd className="flex items-center gap-2 text-foreground">
                    <span className={cn('size-1.5 rounded-full', online ? 'bg-positive' : 'bg-muted-foreground/60')} />
                    {online ? 'Online' : 'Offline'}
                  </dd>
                </div>
                <div className="flex h-11 items-center justify-between gap-4 text-sm">
                  <dt className="text-subtle-foreground">Last updated</dt>
                  <dd className="font-mono text-xs text-foreground">{lastReading}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tabs */}
      <div className="space-y-4">
        <div className="overflow-x-auto border-b border-border">
          <nav className="flex min-w-max gap-1" aria-label="Tabs" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  '-mb-px h-10 cursor-pointer border-b-2 px-3 text-sm outline-none transition-colors duration-150 ease-ui focus-visible:text-foreground',
                  activeTab === tab.id
                    ? 'border-brand text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Contents */}
        <div className="py-2">
          {/* Tab 1: Chart */}
          {activeTab === 'chart' && (
            <Card>
              <CardContent className="space-y-5">
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="chart-date" className="text-subtle-foreground">Date</Label>
                    <Input
                      id="chart-date"
                      type="date"
                      className="w-40"
                      value={chartDate}
                      onChange={(e) => setChartDate(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={goToPreviousDay}>
                      <ChevronLeft strokeWidth={1.5} /> Previous day
                    </Button>
                    <Button variant="outline" size="sm" onClick={setTodayDate} disabled={isTodayActive}>
                      Today
                    </Button>
                    <Button variant="outline" size="sm" onClick={goToNextDay} disabled={isTodayActive}>
                      Next day <ChevronRight strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>

                {dailyChartQuery.isLoading ? (
                  <div className="h-80 animate-pulse rounded-lg bg-muted" />
                ) : !dailyChartQuery.data || dailyChartQuery.data.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No readings on this date</p>
                ) : (
                  <WaterLevelChart data={formatChartData(dailyChartQuery.data)} />
                )}
              </CardContent>
            </Card>
          )}

          {/* Tab 2: History */}
          {activeTab === 'history' && (
            <Card>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-5 items-end">
                  <div className="space-y-1">
                    <Label>Start Date</Label>
                    <Input type="date" value={historyStartDate} onChange={(e) => setHistoryStartDate(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Start Time</Label>
                    <Input type="time" step="1" value={historyStartTime} onChange={(e) => setHistoryStartTime(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>End Date</Label>
                    <Input type="date" value={historyEndDate} onChange={(e) => setHistoryEndDate(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>End Time</Label>
                    <Input type="time" step="1" value={historyEndTime} onChange={(e) => setHistoryEndTime(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={applyHistoryFilter} className="flex-1">
                      Filter
                    </Button>
                    <Button onClick={exportHistoryCSV} variant="secondary" className="flex-1">
                      Export CSV
                    </Button>
                  </div>
                </div>

                <DataTable
                  columns={historyColumns}
                  data={historyQuery.data?.data || []}
                  loading={historyQuery.isLoading}
                  pageSize={10}
                  emptyMessage="No readings in this range"
                />

                {historyQuery.data?.pagination && (
                  <div className="flex items-center justify-between mt-4">
                    <span className="font-mono text-xs text-muted-foreground">
                      Page {historyPage} of {historyQuery.data.pagination.pages} · {historyQuery.data.pagination.total} readings
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={historyPage === 1}
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={historyPage === historyQuery.data.pagination.pages}
                        onClick={() => setHistoryPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Tab 3: Custom Chart */}
          {activeTab === 'custom-chart' && (
            <Card>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-5 items-end">
                  <div className="space-y-1">
                    <Label>Start Date</Label>
                    <Input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Start Time</Label>
                    <Input type="time" value={customStartTime} onChange={(e) => setCustomStartTime(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>End Date</Label>
                    <Input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>End Time</Label>
                    <Input type="time" value={customEndTime} onChange={(e) => setCustomEndTime(e.target.value)} />
                  </div>
                  <Button onClick={applyCustomChartFilter}>
                    Search
                  </Button>
                </div>

                {customChartQuery.isLoading ? (
                  <div className="h-80 animate-pulse rounded-lg bg-muted" />
                ) : !customChartQuery.data || customChartQuery.data.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No readings in this range</p>
                ) : (
                  <WaterLevelChart data={formatChartData(customChartQuery.data)} />
                )}
              </CardContent>
            </Card>
          )}

          {/* Tab 4: OTA */}
          {activeTab === 'ota' && (
            <Card>
              <CardContent>
                <form onSubmit={handleOtaUpload} className="space-y-4">
                  <div className="grid gap-6 md:grid-cols-2 items-center">
                    <div className="space-y-1.5">
                      <Label htmlFor="ota-file">OTA file (.bin or .hex)</Label>
                      <Input
                        id="ota-file"
                        type="file"
                        accept=".bin,.hex"
                        ref={otaFileInput}
                        required
                      />
                    </div>
                    <div className="space-y-2 rounded-lg bg-muted p-4 text-sm">
                      <p className="flex gap-3"><span className="w-40 text-muted-foreground">Current version</span><span className="font-mono text-xs leading-5">{historyQuery.data?.data?.[0]?.version ?? 'N/A'}</span></p>
                      <p className="flex gap-3"><span className="w-40 text-muted-foreground">Last updated</span><span className="font-mono text-xs leading-5">{underpass.ota_updated_at
                          ? format(new Date(underpass.ota_updated_at), DATE_TIME)
                          : 'N/A'}</span></p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <Button type="submit" disabled={uploadOta.isPending}>
                      Upload
                    </Button>
                    <Button type="button" variant="secondary" onClick={handleOtaReset} disabled={resetOta.isPending}>
                      Reset
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Tab 5: Calibrate */}
          {activeTab === 'calibrate' && (
            <Card>
              <CardContent className="space-y-6">
                {/* Submersible Calibrate */}
                <div className="space-y-4">
                  <h3 className="text-base font-medium">Submersible calibration</h3>
                  <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                    <div className="flex gap-4">
                      <Button onClick={() => handleCalibrateAction('set')} disabled={calibrate.isPending}>
                        Calibrate submersible
                      </Button>
                      <Button variant="secondary" onClick={() => handleCalibrateAction('reset')} disabled={calibrate.isPending}>
                        Reset submersible
                      </Button>
                    </div>
                    <div className="space-y-2 text-sm">
                      <p className="flex gap-3"><span className="w-40 text-muted-foreground">Calibrated data</span><span className="font-mono text-xs leading-5">{underpass.calibrate_data ?? 'N/A'}</span></p>
                      <p className="flex gap-3"><span className="w-40 text-muted-foreground">Last updated</span><span className="font-mono text-xs leading-5">{underpass.submersible_updated_at
                          ? format(new Date(underpass.submersible_updated_at), DATE_TIME)
                          : 'N/A'}</span></p>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-border" />

                {/* LiDAR Calibrate */}
                <div className="space-y-4">
                  <h3 className="text-base font-medium">LiDAR calibration</h3>
                  <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                    <div className="flex gap-4">
                      <Button onClick={() => handleLidarCalibrateAction('set')} disabled={lidarCalibrate.isPending}>
                        Calibrate LiDAR
                      </Button>
                      <Button variant="secondary" onClick={() => handleLidarCalibrateAction('reset')} disabled={lidarCalibrate.isPending}>
                        Reset LiDAR
                      </Button>
                    </div>
                    <div className="space-y-2 text-sm">
                      <p className="flex gap-3"><span className="w-40 text-muted-foreground">Calibrated data</span><span className="font-mono text-xs leading-5">{underpass.lidar_calibrate_data ?? 'N/A'}</span></p>
                      <p className="flex gap-3"><span className="w-40 text-muted-foreground">Last updated</span><span className="font-mono text-xs leading-5">{underpass.lidar_updated_at
                          ? format(new Date(underpass.lidar_updated_at), DATE_TIME)
                          : 'N/A'}</span></p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tab 6: Video Streaming */}
          {activeTab === 'video' && (
            <Card>
              <CardContent>
                <VideoPlayer
                  cameras={underpass.cameras || []}
                  underpassId={Number(id)}
                />
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Confirm Action Dialog */}
      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={confirmAction === 'up' ? 'Open Barrier' : 'Close Barrier'}
        description={
          confirmAction === 'up'
            ? `Are you sure you want to open the barrier at ${underpass.underpass_name || 'this underpass'}?`
            : `Are you sure you want to close the barrier at ${underpass.underpass_name || 'this underpass'}?`
        }
        confirmLabel={confirmAction === 'up' ? 'Open' : 'Close'}
        variant={confirmAction === 'down' ? 'destructive' : 'default'}
        onConfirm={() => confirmAction && handleBarrierAction(confirmAction)}
        loading={changeBarrier.isPending}
      />
    </motion.div>
  );
}
