'use client';

import { useParams } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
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
  useStartStream,
  useStopStream,
  useStreamHeartbeat,
} from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/tables/data-table';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { WaterLevelGauge } from '@/components/charts/water-level-gauge';
import { toast } from 'sonner';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Activity,
  MapPin,
  AlertCircle,
  RefreshCw,
  Calendar,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import Link from 'next/link';
import { ColumnDef } from '@tanstack/react-table';
import { UnderpassHistory } from '@/types';
import { format, subDays, addDays, parse } from 'date-fns';
import { isUnderpassClosed, isStatusClosed } from '@/lib/barrier';
import Hls from 'hls.js';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const historyColumns: ColumnDef<UnderpassHistory>[] = [
  {
    accessorKey: 'created_at',
    header: 'Timestamp',
    cell: ({ row }) => format(new Date(row.original.created_at), 'dd-MM-yyyy hh:mm:ss a'),
  },
  {
    accessorKey: 'percentage',
    header: 'Water Level',
    cell: ({ row }) => (
      <span>{row.original.percentage != null ? `${row.original.percentage}%` : '-'}</span>
    ),
  },
  {
    accessorKey: 'barrier_status',
    header: 'Barrier Status',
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
    header: 'Water Level (calc)',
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

  // Tab 6: Video Streaming States & Mutations
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [streamUrl, setStreamUrl] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamStatus, setStreamStatus] = useState('Not started');
  const videoRef = useRef<HTMLVideoElement>(null);

  const startStream = useStartStream();
  const stopStream = useStopStream();
  const sendHeartbeat = useStreamHeartbeat();

  // Initialize selected camera id
  useEffect(() => {
    if (underpass?.cameras && underpass.cameras.length > 0 && !selectedCameraId) {
      setSelectedCameraId(String(underpass.cameras[0].id));
    }
  }, [underpass, selectedCameraId]);

  // RTSP Video Player HLS attachment
  useEffect(() => {
    if (!streamUrl || !videoRef.current) return;

    const video = videoRef.current;
    let hls: Hls | null = null;

    setStreamStatus('Loading stream...');

    const fullUrl = streamUrl.startsWith('http') ? streamUrl : `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}${streamUrl}`;

    if (Hls.isSupported()) {
      hls = new Hls();
      hls.loadSource(fullUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setStreamStatus('Playing');
        video.play().catch((err) => console.log('HLS play error:', err));
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          console.error(`Fatal HLS error: ${data.type}`);
          setStreamStatus('Error loading stream');
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = fullUrl;
      video.addEventListener('loadedmetadata', () => {
        setStreamStatus('Playing');
        video.play().catch((err) => console.log('Video play error:', err));
      });
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [streamUrl]);

  // Video heartbeat interval
  useEffect(() => {
    if (!isStreaming || !selectedCameraId) return;

    const interval = setInterval(() => {
      sendHeartbeat.mutate({
        cameraId: Number(selectedCameraId),
        userpassId: Number(id),
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [isStreaming, selectedCameraId, id, sendHeartbeat]);

  const handleStartStream = async () => {
    if (!selectedCameraId) {
      toast.error('No camera selected');
      return;
    }
    setStreamStatus('Starting stream...');
    try {
      const res = await startStream.mutateAsync({
        cameraId: Number(selectedCameraId),
        userpassId: Number(id),
      });
      if (res.success && res.stream_url) {
        setStreamUrl(res.stream_url);
        setIsStreaming(true);
        toast.success('Stream started');
      } else {
        setStreamStatus('Failed to start stream');
        toast.error('Failed to start stream process');
      }
    } catch {
      setStreamStatus('Failed to start stream');
      toast.error('Failed to request stream');
    }
  };

  const handleStopStream = async () => {
    setIsStreaming(false);
    setStreamUrl('');
    setStreamStatus('Stopped');
    if (videoRef.current) {
      videoRef.current.src = '';
    }
    try {
      await stopStream.mutateAsync({
        cameraId: Number(selectedCameraId),
        userpassId: Number(id),
      });
      toast.success('Stream stopped');
    } catch {
      toast.error('Failed to notify stop stream');
    }
  };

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
    toast.success('History exported successfully as CSV');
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
      toast.success('OTA file uploaded successfully');
      refetch();
    } catch {
      toast.error('Failed to upload OTA file');
    }
  };

  const handleOtaReset = async () => {
    try {
      await resetOta.mutateAsync(Number(id));
      toast.success('OTA status reset successfully');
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

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Detail Page Header */}
      <motion.div className="flex items-center gap-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }}>
        <Link href="/">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{underpass.underpass_name || 'Unnamed'}</h1>
          <p className="text-sm text-muted-foreground">
            Device: <span className="font-mono">{underpass.device_id || '-'}</span>
            {underpass.mac_id && (
              <>
                {' | '}MAC: <span className="font-mono">{underpass.mac_id}</span>
              </>
            )}
          </p>
        </div>
      </motion.div>

      {/* Top Section Layout Grid */}
      <motion.div className="grid gap-6 md:grid-cols-2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
        {/* Left Side: Water Level Meter (Gauge) and depth statistics */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-center">
              Water Level Meter ({underpass.percentage || 0}%)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-between pb-6">
            <div className="flex justify-center w-full py-4">
              <WaterLevelGauge percentage={underpass.percentage} />
            </div>

            <div className="grid grid-cols-3 gap-3 w-full mt-4">
              <div className="bg-muted/40 border border-border/50 rounded-lg p-3 text-center">
                <span className="text-xs text-muted-foreground block mb-1">Underpass Depth</span>
                <span className="text-lg font-bold">{underpass.height || '-'}</span>
              </div>
              <div className="bg-muted/40 border border-border/50 rounded-lg p-3 text-center">
                <span className="text-xs text-muted-foreground block mb-1">Closing Depth</span>
                <span className="text-lg font-bold">{underpass.closing_height || '-'}</span>
              </div>
              <div className="bg-muted/40 border border-border/50 rounded-lg p-3 text-center">
                <span className="text-xs text-muted-foreground block mb-1">Current Depth</span>
                <span className="text-lg font-bold">
                  {Math.max(0, Math.ceil(Number(underpass.height || 0) - Number(underpass.lidar_distance || 0)))}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Side: Manual Barrier Controls & Detail Info Cards */}
        <div className="flex flex-col gap-4">
          {/* Manual Barrier Control Card */}
          {user && (user.role === 'SuperAdmin' || user.role === 'Underpass') && (
            <Card className={cn("transition-all duration-300", barrierClosed && "ring-1 ring-destructive/30")}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold">Manual Barrier Control</CardTitle>
              </CardHeader>
              <CardContent className="flex gap-4">
                <motion.div
                  className="flex-1"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Button
                    onClick={() => setConfirmAction('up')}
                    disabled={changeBarrier.isPending}
                    variant="default"
                    className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                  >
                    <ArrowUp className="mr-2 h-4 w-4" /> Up
                  </Button>
                </motion.div>
                <motion.div
                  className="flex-1"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Button
                    onClick={() => setConfirmAction('down')}
                    disabled={changeBarrier.isPending}
                    variant="destructive"
                    className="w-full"
                  >
                    <ArrowDown className="mr-2 h-4 w-4" /> Down
                  </Button>
                </motion.div>
              </CardContent>
            </Card>
          )}

          {/* Underpass Name Info Card */}
          <Card className="p-4 flex items-center gap-4 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 bg-purple-50/50 dark:bg-purple-950/10 border-purple-100/80 dark:border-purple-900/30">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/40 rounded-full text-purple-600 dark:text-purple-400">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Underpass Name</span>
              <span className="font-semibold text-sm block">{underpass.underpass_name}</span>
            </div>
          </Card>

          {/* Slaves List or Single Barrier Status */}
          {underpass.slaves && Array.isArray(underpass.slaves) && underpass.slaves.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {underpass.slaves.map((slave: any, index: number) => {
                const slaveAddr = slave.slave_addr ?? '';
                const leftStatus = slave.left_status ?? 0;
                const rightStatus = slave.right_status ?? 0;
                const wifiStatus = slave.wifi_status ?? 0;
                const wifiText = wifiStatus === 1 ? 'ON' : 'OFF';

                const leftIsClosed = isStatusClosed(leftStatus);
                const rightIsClosed = isStatusClosed(rightStatus);

                return (
                  <div key={index} className="contents">
                    {leftStatus !== 111 && (
                      <Card className={cn(
                        "p-4 flex items-center gap-4 border transition-all duration-300 hover:shadow-md hover:-translate-y-0.5",
                        leftIsClosed 
                          ? "bg-orange-50/50 dark:bg-orange-950/10 border-orange-100/80 dark:border-orange-900/30" 
                          : "bg-blue-50/50 dark:bg-blue-950/10 border-blue-100/80 dark:border-blue-900/30"
                      )}>
                        <div className={cn(
                          "p-3 rounded-full",
                          leftIsClosed 
                            ? "bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400" 
                            : "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                        )}>
                          <Activity className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] sm:text-xs text-muted-foreground block truncate">Slave {slaveAddr} Left (WiFi: {wifiText})</span>
                          <span className="font-semibold text-sm block">{leftIsClosed ? 'Closed' : 'Open'}</span>
                        </div>
                      </Card>
                    )}
                    {rightStatus !== 111 && (
                      <Card className={cn(
                        "p-4 flex items-center gap-4 border transition-all duration-300 hover:shadow-md hover:-translate-y-0.5",
                        rightIsClosed 
                          ? "bg-orange-50/50 dark:bg-orange-950/10 border-orange-100/80 dark:border-orange-900/30" 
                          : "bg-blue-50/50 dark:bg-blue-950/10 border-blue-100/80 dark:border-blue-900/30"
                      )}>
                        <div className={cn(
                          "p-3 rounded-full",
                          rightIsClosed 
                            ? "bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400" 
                            : "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                        )}>
                          <Activity className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-[10px] sm:text-xs text-muted-foreground block truncate">Slave {slaveAddr} Right (WiFi: {wifiText})</span>
                          <span className="font-semibold text-sm block">{rightIsClosed ? 'Closed' : 'Open'}</span>
                        </div>
                      </Card>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <Card className={cn(
                "p-4 flex items-center gap-4 border transition-all duration-300 hover:shadow-md hover:-translate-y-0.5",
                barrierClosed 
                  ? "bg-orange-50/50 dark:bg-orange-950/10 border-orange-100/80 dark:border-orange-900/30" 
                  : "bg-blue-50/50 dark:bg-blue-950/10 border-blue-100/80 dark:border-blue-900/30"
              )}>
                <div className={cn(
                  "p-3 rounded-full",
                  barrierClosed 
                    ? "bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400" 
                    : "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                )}>
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Barrier Status</span>
                  <span className="font-semibold text-sm block">{barrierClosed ? 'Closed' : 'Open'}</span>
                </div>
              </Card>

              <Card className="p-4 flex items-center gap-4 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 bg-teal-50/50 dark:bg-teal-950/10 border-teal-100/80 dark:border-teal-900/30">
                <div className="p-3 bg-teal-100 dark:bg-teal-900/40 rounded-full text-teal-600 dark:text-teal-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Publicly Accessible</span>
                  <span className="font-semibold text-sm block">{barrierClosed ? 'No' : 'Yes'}</span>
                </div>
              </Card>
            </div>
          )}

          {/* Last Updated Card */}
          <Card className="p-4 flex items-center gap-4 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 bg-emerald-50/50 dark:bg-emerald-950/10 border-emerald-100/80 dark:border-emerald-900/30">
            <div className="p-3 bg-emerald-100 dark:bg-emerald-900/40 rounded-full text-emerald-600 dark:text-emerald-400">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Last Updated Date & Time</span>
              <span className="font-semibold text-sm block">
                {historyQuery.data?.data?.[0]
                  ? format(new Date(historyQuery.data.data[0].created_at), 'dd-MM-yyyy hh:mm:ss a')
                  : 'N/A'}
              </span>
            </div>
          </Card>

          {/* Device Status Card */}
          <Card className={cn(
            "p-4 flex items-center gap-4 border transition-all duration-300 hover:shadow-md hover:-translate-y-0.5",
            underpass.underpass_status === 1 
              ? "bg-emerald-50/50 dark:bg-emerald-950/10 border-emerald-100/80 dark:border-emerald-900/30" 
              : "bg-rose-50/50 dark:bg-rose-950/10 border-rose-100/80 dark:border-rose-900/30"
          )}>
            <div className={cn(
              "p-3 rounded-full relative",
              underpass.underpass_status === 1 
                ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400" 
                : "bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400"
            )}>
              {underpass.underpass_status === 1 ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
              {underpass.underpass_status === 1 && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5">
                  <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75" />
                  <span className="absolute inset-0 rounded-full bg-emerald-500" />
                </span>
              )}
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Device Status</span>
              <span className="font-semibold text-sm block">{underpass.underpass_status === 1 ? 'Online' : 'Offline'}</span>
            </div>
          </Card>
        </div>
      </motion.div>

      {/* Tabs Container */}
      <motion.div className="mt-8 space-y-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}>
        <div className="border-b border-border overflow-x-auto">
          <nav className="flex space-x-1 sm:space-x-4 min-w-max pb-1" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('chart')}
              className={cn(
                "py-2 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors cursor-pointer",
                activeTab === 'chart'
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              Chart
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={cn(
                "py-2 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors cursor-pointer",
                activeTab === 'history'
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              History
            </button>
            <button
              onClick={() => setActiveTab('custom-chart')}
              className={cn(
                "py-2 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors cursor-pointer",
                activeTab === 'custom-chart'
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              Custom Chart
            </button>
            {user && user.role === 'SuperAdmin' && (
              <>
                <button
                  onClick={() => setActiveTab('ota')}
                  className={cn(
                    "py-2 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors cursor-pointer",
                    activeTab === 'ota'
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  OTA
                </button>
                <button
                  onClick={() => setActiveTab('calibrate')}
                  className={cn(
                    "py-2 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors cursor-pointer",
                    activeTab === 'calibrate'
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  Calibrate
                </button>
              </>
            )}
            <button
              onClick={() => setActiveTab('video')}
              className={cn(
                "py-2 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors cursor-pointer",
                activeTab === 'video'
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              Video Streaming
            </button>
          </nav>
        </div>

        {/* Tab Contents */}
        <div className="py-2">
          {/* Tab 1: Chart */}
          {activeTab === 'chart' && (
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="chart-date">Date:</Label>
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
                      Previous
                    </Button>
                    <Button variant="outline" size="sm" onClick={setTodayDate} disabled={isTodayActive}>
                      Today
                    </Button>
                    <Button variant="outline" size="sm" onClick={goToNextDay} disabled={isTodayActive}>
                      Next
                    </Button>
                  </div>
                </div>

                {dailyChartQuery.isLoading ? (
                  <div className="h-64 animate-pulse rounded-md bg-muted" />
                ) : !dailyChartQuery.data || dailyChartQuery.data.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No history data available for this date</p>
                ) : (
                  <ResponsiveContainer width="100%" height={320}>
                    <AreaChart data={formatChartData(dailyChartQuery.data)}>
                      <defs>
                        <linearGradient id="dailyWaterGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="dailyLidarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="dailySubGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="time" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                      <YAxis className="text-muted-foreground" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 'var(--radius)',
                        }}
                      />
                      <Legend />
                      <Area type="monotone" dataKey="waterLevel" stroke="#3b82f6" fill="url(#dailyWaterGrad)" name="Water Level %" dot={false} strokeWidth={2} />
                      <Area type="monotone" dataKey="lidar" stroke="#8b5cf6" fill="url(#dailyLidarGrad)" name="LiDAR Distance (cm)" dot={false} strokeWidth={2} />
                      <Area type="monotone" dataKey="submersible" stroke="#10b981" fill="url(#dailySubGrad)" name="Submersible Value" dot={false} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          )}

          {/* Tab 2: History */}
          {activeTab === 'history' && (
            <Card>
              <CardContent className="pt-6 space-y-4">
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
                  emptyMessage="No history records found."
                />

                {historyQuery.data?.pagination && (
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-sm text-muted-foreground">
                      Page {historyPage} of {historyQuery.data.pagination.pages} (Total: {historyQuery.data.pagination.total})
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
              <CardContent className="pt-6 space-y-4">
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
                  <div className="h-64 animate-pulse rounded-md bg-muted" />
                ) : !customChartQuery.data || customChartQuery.data.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No history data available for this range</p>
                ) : (
                  <ResponsiveContainer width="100%" height={320}>
                    <AreaChart data={formatChartData(customChartQuery.data)}>
                      <defs>
                        <linearGradient id="customWaterGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="customLidarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="customSubGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="time" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                      <YAxis className="text-muted-foreground" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: 'var(--radius)',
                        }}
                      />
                      <Legend />
                      <Area type="monotone" dataKey="waterLevel" stroke="#3b82f6" fill="url(#customWaterGrad)" name="Water Level %" dot={false} strokeWidth={2} />
                      <Area type="monotone" dataKey="lidar" stroke="#8b5cf6" fill="url(#customLidarGrad)" name="LiDAR Distance (cm)" dot={false} strokeWidth={2} />
                      <Area type="monotone" dataKey="submersible" stroke="#10b981" fill="url(#customSubGrad)" name="Submersible Value" dot={false} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          )}

          {/* Tab 4: OTA */}
          {activeTab === 'ota' && (
            <Card>
              <CardContent className="pt-6">
                <form onSubmit={handleOtaUpload} className="space-y-4">
                  <div className="grid gap-6 md:grid-cols-2 items-center">
                    <div className="space-y-1.5">
                      <Label htmlFor="ota-file">Upload OTA File (.bin, .hex)</Label>
                      <Input
                        id="ota-file"
                        type="file"
                        accept=".bin,.hex"
                        ref={otaFileInput}
                        required
                      />
                    </div>
                    <div className="space-y-1 text-sm bg-muted/30 p-3 border border-border rounded-lg">
                      <p><strong>Current Version:</strong> {historyQuery.data?.data?.[0]?.version ?? 'N/A'}</p>
                      <p>
                        <strong>Last Updated:</strong>{' '}
                        {underpass.ota_updated_at
                          ? format(new Date(underpass.ota_updated_at), 'dd-MM-yyyy, HH:mm:ss')
                          : 'N/A'}
                      </p>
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
              <CardContent className="pt-6 space-y-6">
                {/* Submersible Calibrate */}
                <div className="space-y-4">
                  <h3 className="text-base font-semibold">Submersible Calibration</h3>
                  <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                    <div className="flex gap-4">
                      <Button onClick={() => handleCalibrateAction('set')} disabled={calibrate.isPending}>
                        Submersible Calibrate
                      </Button>
                      <Button variant="secondary" onClick={() => handleCalibrateAction('reset')} disabled={calibrate.isPending}>
                        Submersible Reset
                      </Button>
                    </div>
                    <div className="text-sm">
                      <p><strong>Submersible Calibrated Data:</strong> {underpass.calibrate_data ?? 'N/A'}</p>
                      <p>
                        <strong>Last Updated At:</strong>{' '}
                        {underpass.submersible_updated_at
                          ? format(new Date(underpass.submersible_updated_at), 'dd-MM-yyyy, HH:mm:ss')
                          : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                <hr className="border-border" />

                {/* LiDAR Calibrate */}
                <div className="space-y-4">
                  <h3 className="text-base font-semibold">LiDAR Calibration</h3>
                  <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                    <div className="flex gap-4">
                      <Button onClick={() => handleLidarCalibrateAction('set')} disabled={lidarCalibrate.isPending}>
                        Lidar Calibrate
                      </Button>
                      <Button variant="secondary" onClick={() => handleLidarCalibrateAction('reset')} disabled={lidarCalibrate.isPending}>
                        Lidar Reset
                      </Button>
                    </div>
                    <div className="text-sm">
                      <p><strong>Lidar Calibrated Data:</strong> {underpass.lidar_calibrate_data ?? 'N/A'}</p>
                      <p>
                        <strong>Last Updated At:</strong>{' '}
                        {underpass.lidar_updated_at
                          ? format(new Date(underpass.lidar_updated_at), 'dd-MM-yyyy, HH:mm:ss')
                          : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tab 6: Video Streaming */}
          {activeTab === 'video' && (
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div className="flex-1 w-full space-y-1.5">
                    <Label htmlFor="camera-select">Select Camera</Label>
                    <select
                      id="camera-select"
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={selectedCameraId}
                      onChange={(e) => setSelectedCameraId(e.target.value)}
                    >
                      {underpass.cameras && underpass.cameras.length > 0 ? (
                        underpass.cameras.map((cam: any) => (
                          <option key={cam.id} value={cam.id}>
                            {cam.label}
                          </option>
                        ))
                      ) : (
                        <option value="">No cameras available</option>
                      )}
                    </select>
                  </div>
                  <div className="flex gap-4 w-full sm:w-auto pt-5">
                    <Button
                      onClick={handleStartStream}
                      disabled={isStreaming || startStream.isPending}
                      className="bg-blue-600 hover:bg-blue-700 text-white flex-1 sm:flex-initial"
                    >
                      Start Stream
                    </Button>
                    <Button
                      onClick={handleStopStream}
                      disabled={!isStreaming || stopStream.isPending}
                      variant="destructive"
                      className="flex-1 sm:flex-initial"
                    >
                      Stop Stream
                    </Button>
                  </div>
                </div>

                <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-border">
                  <video ref={videoRef} controls autoPlay className="w-full h-full" />
                  {startStream.isPending && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-white gap-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
                      <span className="text-sm">Starting stream...</span>
                    </div>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-2">
                  Stream Status: <strong className="text-foreground">{streamStatus}</strong>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </motion.div>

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
