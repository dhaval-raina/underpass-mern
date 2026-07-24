'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Hls from 'hls.js';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { Camera } from '@/types';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  Play,
  Square,
  RotateCcw,
  Maximize,
  Minimize,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface VideoPlayerProps {
  cameras: Camera[];
  underpassId: number;
}

const MAX_RETRIES = 5;
const LOADING_TIMEOUT_MS = 120_000;
const HEARTBEAT_INTERVAL_MS = 10_000;
const CACHE_BUST_TOKEN = Date.now();

/** Formats seconds into HH:MM:SS or MM:SS display string. Returns "--:--" for invalid inputs. */
function fmtTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return '--:--';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * HLS.js video player for streaming RTSP cameras via the backend stream API.
 * - Camera selection dropdown, Start/Stop stream controls
 * - Heartbeat monitoring to detect FFmpeg process death
 * - Auto-retry with exponential backoff (up to MAX_RETRIES)
 * - Fullscreen toggle, custom seek bar with buffered/progress indicators
 * - Overlay controls auto-hide after 3s of inactivity while playing
 * - Loading timeout (120s) to prevent infinite buffering
 */
export default function VideoPlayer({ cameras, underpassId }: VideoPlayerProps) {
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const activeCameraId =
    selectedCameraId && cameras.some((c) => String(c.id) === selectedCameraId)
      ? selectedCameraId
      : cameras[0]
      ? String(cameras[0].id)
      : '';
  const [streamUrl, setStreamUrl] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamStatus, setStreamStatus] = useState('Not started');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [displayRetries, setDisplayRetries] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [lastError, setLastError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);
  const isStreamingRef = useRef(false);
  const loadAttemptRef = useRef(0);

  useEffect(() => {
    isStreamingRef.current = isStreaming;
  }, [isStreaming]);

  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }, []);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  const clearLoadingTimeout = useCallback(() => {
    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = null;
    }
  }, []);

  const doStopStream = useCallback(async () => {
    setIsStreaming(false);
    isStreamingRef.current = false;
    setStreamUrl('');
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);
    destroyHls();
    stopHeartbeat();
    clearLoadingTimeout();

    if (videoRef.current) {
      videoRef.current.src = '';
      videoRef.current.load();
    }

    try {
      await api.post('/api/stream/stop', {
        cameraId: Number(activeCameraId),
        userpassId: underpassId,
      });
    } catch {}
  }, [activeCameraId, underpassId, destroyHls, stopHeartbeat, clearLoadingTimeout]);

  const startHeartbeat = useCallback(() => {
    stopHeartbeat();
    heartbeatRef.current = setInterval(async () => {
      if (!isStreamingRef.current) return;
      try {
        const res = await api.post('/api/stream/heartbeat', {
          cameraId: Number(activeCameraId),
          userpassId: underpassId,
        });
        if (res.data.stream_alive === false) {
          setStreamStatus('Stream lost — FFmpeg process died');
          doStopStream();
        }
      } catch {}
    }, HEARTBEAT_INTERVAL_MS);
  }, [activeCameraId, underpassId, stopHeartbeat, doStopStream]);

  const updateTime = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    setDuration(v.duration);
    if (v.buffered.length > 0) {
      setBufferedEnd(v.buffered.end(v.buffered.length - 1));
    }
  }, []);

  const seekTo = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    const bar = e.currentTarget;
    if (!v || !isFinite(v.duration)) return;
    const rect = bar.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    v.currentTime = fraction * v.duration;
  }, []);

  useEffect(() => {
    if (!streamUrl || !videoRef.current) return;

    const video = videoRef.current;
    let timedOut = false;
    loadAttemptRef.current += 1;
    const currentAttempt = loadAttemptRef.current;

    setStreamStatus('Loading stream...');
    setIsLoading(true);
    setLastError('');

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    const rawUrl = streamUrl.startsWith('http') ? streamUrl : `${baseUrl}${streamUrl}`;
    const fullUrl = `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}_t=${Date.now()}`;

    const loadingTimer = setTimeout(() => {
      if (currentAttempt !== loadAttemptRef.current) return;
      timedOut = true;
      setIsLoading(false);
      setStreamStatus('Timed out — verify camera is online');
      destroyHls();
    }, LOADING_TIMEOUT_MS);

    loadingTimeoutRef.current = loadingTimer;

    function onPlaying() {
      if (timedOut || currentAttempt !== loadAttemptRef.current) return;
      clearTimeout(loadingTimer);
      setIsLoading(false);
      setStreamStatus('Playing');
      retryCountRef.current = 0;
      setDisplayRetries(0);
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        // Live stream tuning
        liveSyncDurationCount: 6,
        liveMaxLatencyDurationCount: 10,
        liveDurationInfinity: true,
        liveBackBufferLength: 6,
        // Buffer sizing — keep small for live feeds
        maxBufferLength: 60,
        maxMaxBufferLength: 120,
        maxBufferSize: 120 * 1000 * 1000, // 120 MB
        maxBufferHole: 0.5,
        backBufferLength: 6,
        // Fragment loading
        fragLoadingTimeOut: 20000,
        fragLoadingMaxRetry: 6,
        fragLoadingRetryDelay: 1000,
        manifestLoadingTimeOut: 20000,
        manifestLoadingMaxRetry: 4,
        manifestLoadingRetryDelay: 1000,
        levelLoadingTimeOut: 20000,
        levelLoadingMaxRetry: 4,
        levelLoadingRetryDelay: 1000,
        startLevel: 0,
      });
      hlsRef.current = hls;

      hls.loadSource(fullUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (timedOut || currentAttempt !== loadAttemptRef.current) return;
        clearTimeout(loadingTimer);
        video.play().catch(() => {});
        onPlaying();
      });

      hls.on(Hls.Events.FRAG_LOADED, () => {
        if (!isStreamingRef.current) return;
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (timedOut || currentAttempt !== loadAttemptRef.current) return;

        const detail = data.details || '';
        const errType = data.type || '';
        const statusCode = data.response?.code || 0;
        const errMsg = `${errType}${detail ? ` — ${detail}` : ''}${statusCode ? ` (HTTP ${statusCode})` : ''}`;

        // Only log fatal errors or first occurrence of stall to avoid console spam
        if (data.fatal) {
          console.error(`[HLS] FATAL: ${errMsg}`, data);
        }

        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn('[HLS] Fatal network error, recovering...');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn('[HLS] Fatal media error, recovering...');
              hls.recoverMediaError();
              break;
            default:
              if (retryCountRef.current < MAX_RETRIES) {
                retryCountRef.current += 1;
                setDisplayRetries(retryCountRef.current);
                const delay = Math.min(1500 * retryCountRef.current, 10000);
                setStreamStatus(`Retry ${retryCountRef.current}/${MAX_RETRIES} in ${delay / 1000}s`);
                setTimeout(() => hls.startLoad(), delay);
              } else {
                setIsLoading(false);
                setStreamStatus(`Failed — ${detail || 'unknown error'}`);
              }
              break;
          }
        } else if (detail === 'bufferStalledError') {
          // Non-fatal buffer stall: seek to live edge to resync
          const v = videoRef.current;
          if (v && !v.paused && hls.liveSyncPosition != null) {
            const liveEdge = hls.liveSyncPosition;
            const drift = liveEdge - v.currentTime;
            if (drift > 2) {
              console.warn(`[HLS] Buffer stall — jumping ${drift.toFixed(1)}s to live edge`);
              v.currentTime = liveEdge;
            }
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = fullUrl;
      video.addEventListener('loadedmetadata', () => {
        if (timedOut || currentAttempt !== loadAttemptRef.current) return;
        clearTimeout(loadingTimer);
        video.play().catch(() => {});
        onPlaying();
      }, { once: true });
    }

    return () => {
      clearTimeout(loadingTimer);
      destroyHls();
    };
  }, [streamUrl, destroyHls]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const handler = () => updateTime();
    v.addEventListener('timeupdate', handler);
    v.addEventListener('progress', handler);
    v.addEventListener('loadedmetadata', handler);
    v.addEventListener('durationchange', handler);
    return () => {
      v.removeEventListener('timeupdate', handler);
      v.removeEventListener('progress', handler);
      v.removeEventListener('loadedmetadata', handler);
      v.removeEventListener('durationchange', handler);
    };
  }, [streamUrl, updateTime]);

  useEffect(() => {
    return () => {
      destroyHls();
      stopHeartbeat();
      clearLoadingTimeout();
    };
  }, [destroyHls, stopHeartbeat, clearLoadingTimeout]);

  const handleStartStream = async () => {
    if (!activeCameraId) return;
    setStreamStatus('Buffering stream (~15-20s)...');
    setIsLoading(true);
    setLastError('');
    retryCountRef.current = 0;
    loadAttemptRef.current += 1;
    setDisplayRetries(0);
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);

    try {
      const res = await api.post('/api/stream/start', {
        cameraId: Number(activeCameraId),
        userpassId: underpassId,
      });
      if (res.data.success && res.data.stream_url) {
        setStreamUrl(res.data.stream_url);
        setIsStreaming(true);
        startHeartbeat();
      } else {
        setStreamStatus(res.data.ffmpeg_error?.slice(0, 80) || 'Failed to start stream');
        setIsLoading(false);
      }
    } catch (err: any) {
      setStreamStatus(
        err?.response?.data?.ffmpeg_error?.slice(0, 80) ||
        err?.response?.data?.message ||
        'Failed to reach server'
      );
      setIsLoading(false);
    }
  };

  const handleStopStream = () => {
    setStreamStatus('Stopped');
    doStopStream();
  };

  const handleRetry = () => {
    retryCountRef.current = 0;
    setDisplayRetries(0);
    handleStartStream();
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {}
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (isStreaming) setShowControls(false);
    }, 3000);
  };

  const isErrorState =
    !isLoading && !isStreaming && streamStatus !== 'Not started' && streamStatus !== 'Stopped';

  const bufferedPct = isFinite(duration) && duration > 0 && bufferedEnd > currentTime
    ? Math.min(100, ((bufferedEnd - currentTime) / Math.max(duration - currentTime, 1)) * 100)
    : 0;

  const progressPct = isFinite(duration) && duration > 0
    ? Math.min(100, (currentTime / duration) * 100)
    : 0;

  if (!cameras || cameras.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        No cameras configured for this underpass
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="flex-1 w-full space-y-1.5">
          <Label htmlFor="camera-select">Select Camera</Label>
          <select
            id="camera-select"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            value={activeCameraId}
            onChange={(e) => setSelectedCameraId(e.target.value)}
          >
            {cameras.map((cam) => (
              <option key={cam.id} value={cam.id}>
                {cam.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-4 w-full sm:w-auto pt-5">
          <Button
            onClick={handleStartStream}
            disabled={isStreaming || isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white flex-1 sm:flex-initial cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Play className="mr-1.5 h-4 w-4" />
            )}
            Start
          </Button>
          <Button
            onClick={handleStopStream}
            disabled={!isStreaming}
            variant="destructive"
            className="flex-1 sm:flex-initial cursor-pointer"
          >
            <Square className="mr-1.5 h-4 w-4" />
            Stop
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className={cn(
          'relative bg-black rounded-lg overflow-hidden border border-border group mx-auto transition-all duration-200',
          isFullscreen
            ? 'w-full h-full max-h-none rounded-none border-none'
            : 'w-full max-w-4xl aspect-video max-h-[380px] sm:max-h-[440px] md:max-h-[460px]'
        )}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => isStreaming && setShowControls(false)}
      >
        <video
          ref={videoRef}
          controls={false}
          autoPlay
          playsInline
          className="w-full h-full object-contain"
        />

        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-white gap-3 z-10">
            <Loader2 className="h-10 w-10 animate-spin text-[#6366F1]" />
            <span className="text-sm font-medium max-w-xs text-center px-4">
              {streamStatus}
            </span>
          </div>
        )}

        {isErrorState && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white gap-4 z-10 p-6">
            <AlertCircle className="h-12 w-12 text-red-400" />
            <p className="text-sm text-center max-w-md wrap-break-word">{streamStatus}</p>
            {lastError && (
              <p className="text-xs text-red-300/70 text-center max-w-md">{lastError}</p>
            )}
            <Button
              onClick={handleRetry}
              className="bg-[#6366F1] hover:bg-[#6366F1]/90 text-white cursor-pointer gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Retry
            </Button>
          </div>
        )}

        {isStreaming && (
          <>
            <div
              className={cn(
                'absolute inset-0 transition-opacity duration-300 z-20',
                showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
              )}
            >
              <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/80 via-black/40 to-transparent pt-16 pb-3">
                {/* Seek bar */}
                <div
                  className="relative mx-3 h-1.5 bg-white/20 rounded-full cursor-pointer group/progress mb-3"
                  onClick={seekTo}
                >
                  <div className="absolute inset-y-0 left-0 bg-white/30 rounded-full" style={{ width: `${bufferedPct}%` }} />
                  <div className="absolute inset-y-0 left-0 bg-indigo-500 rounded-full" style={{ width: `${progressPct}%` }} />
                  <div className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-indigo-400 rounded-full shadow opacity-0 group-hover/progress:opacity-100 transition-opacity" style={{ left: `calc(${progressPct}% - 6px)` }} />
                </div>

                {/* Time display & controls */}
                <div className="flex items-center justify-between mx-3">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleStopStream}
                      className="bg-white/20 hover:bg-white/30 text-white rounded-full p-1.5 transition-all cursor-pointer"
                      aria-label="Stop"
                    >
                      <Square className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs text-white/90 font-mono">
                      {fmtTime(currentTime)}
                      <span className="text-white/50 mx-1">/</span>
                      <span className="text-white/50">{isFinite(duration) ? fmtTime(duration) : 'LIVE'}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleFullscreen}
                      className="bg-white/20 hover:bg-white/30 text-white rounded-full p-1.5 transition-all cursor-pointer"
                      aria-label="Toggle fullscreen"
                    >
                      {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/50 text-white text-xs px-2.5 py-1 rounded-full z-30">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              {fmtTime(currentTime)}
            </div>
          </>
        )}
      </div>

      <div className="flex items-center justify-between flex-wrap gap-1">
        <div className="text-xs text-muted-foreground">
          Status:{' '}
          <strong
            className={cn(
              'text-foreground',
              streamStatus === 'Playing' && 'text-green-600',
              isErrorState && 'text-red-500'
            )}
          >
            {streamStatus}
          </strong>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {displayRetries > 0 && (
            <span className="text-amber-500">Retries: {displayRetries}/{MAX_RETRIES}</span>
          )}
          {lastError && !isErrorState && (
            <span className="text-red-400 truncate max-w-[200px]" title={lastError}>
              {lastError}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
