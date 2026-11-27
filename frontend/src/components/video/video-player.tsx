'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Hls from 'hls.js';
import { Button, buttonVariants } from '@/components/ui/button';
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
      <p className="py-8 text-center text-sm text-muted-foreground">
        No cameras configured for this underpass
      </p>
    );
  }

  const overlayButtonClass = cn(
    buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
    'text-white hover:bg-white/15 hover:text-white dark:hover:bg-white/15'
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-end">
        <div className="w-full flex-1 space-y-2">
          <Label htmlFor="camera-select">Camera</Label>
          <select
            id="camera-select"
            className="h-8 w-full min-w-0 cursor-pointer rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none transition-colors duration-150 ease-ui focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30 [&>option]:bg-popover [&>option]:text-popover-foreground"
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
        <div className="flex w-full gap-2 sm:w-auto">
          <Button
            onClick={handleStartStream}
            disabled={isStreaming || isLoading}
            className="flex-1 sm:flex-initial"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" strokeWidth={1.5} />
            ) : (
              <Play strokeWidth={1.5} />
            )}
            Start
          </Button>
          <Button
            onClick={handleStopStream}
            disabled={!isStreaming}
            variant="destructive"
            className="flex-1 sm:flex-initial"
          >
            <Square strokeWidth={1.5} />
            Stop
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className={cn(
          'group relative mx-auto overflow-hidden rounded-lg border border-border bg-black',
          isFullscreen
            ? 'h-full w-full max-h-none rounded-none border-none'
            : 'aspect-video w-full max-w-4xl max-h-95 sm:max-h-110 md:max-h-115'
        )}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => isStreaming && setShowControls(false)}
      >
        <video
          ref={videoRef}
          controls={false}
          autoPlay
          playsInline
          className="h-full w-full object-contain"
        />

        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/75 text-white">
            <Loader2 className="size-6 animate-spin text-white/70" strokeWidth={1.5} />
            <span className="max-w-xs px-4 text-center text-sm text-white/90">
              {streamStatus}
            </span>
          </div>
        )}

        {isErrorState && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black/80 p-6 text-white">
            <AlertCircle className="size-6 text-destructive" strokeWidth={1.5} />
            <p className="max-w-md text-center text-sm wrap-break-word text-white/90">{streamStatus}</p>
            {lastError && (
              <p className="max-w-md text-center text-xs text-white/60">{lastError}</p>
            )}
            <Button onClick={handleRetry} variant="secondary">
              <RotateCcw strokeWidth={1.5} />
              Retry
            </Button>
          </div>
        )}

        {isStreaming && (
          <>
            <div
              className={cn(
                'absolute inset-0 z-20 transition-opacity duration-200 ease-ui',
                showControls ? 'opacity-100' : 'pointer-events-none opacity-0'
              )}
            >
              <div className="absolute right-0 bottom-0 left-0 bg-black/60 pt-3 pb-2">
                {/* Seek bar */}
                <div
                  className="group/progress relative mx-3 mb-2 h-1 cursor-pointer rounded-full bg-white/20"
                  onClick={seekTo}
                >
                  <div className="absolute inset-y-0 left-0 rounded-full bg-white/30" style={{ width: `${bufferedPct}%` }} />
                  <div className="absolute inset-y-0 left-0 rounded-full bg-white/90" style={{ width: `${progressPct}%` }} />
                  <div className="absolute top-1/2 size-3 -translate-y-1/2 rounded-full bg-white opacity-0 transition-opacity duration-150 ease-ui group-hover/progress:opacity-100" style={{ left: `calc(${progressPct}% - 6px)` }} />
                </div>

                {/* Time display & controls */}
                <div className="mx-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStopStream}
                      className={overlayButtonClass}
                      aria-label="Stop"
                    >
                      <Square className="size-4" strokeWidth={1.5} />
                    </button>
                    <span className="font-mono text-xs text-white/90">
                      {fmtTime(currentTime)}
                      <span className="mx-1 text-white/50">/</span>
                      <span className="text-white/50">{isFinite(duration) ? fmtTime(duration) : 'Live'}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className={overlayButtonClass}
                      aria-label="Toggle fullscreen"
                    >
                      {isFullscreen ? (
                        <Minimize className="size-4" strokeWidth={1.5} />
                      ) : (
                        <Maximize className="size-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute top-3 right-3 z-30 flex items-center gap-2 rounded-md bg-black/60 px-2 py-1 text-xs text-white">
              <span className="size-1.5 rounded-full bg-destructive" aria-hidden />
              Live
              <span className="font-mono text-white/70">{fmtTime(currentTime)}</span>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Status</span>
          <span
            className={cn(
              'inline-flex items-center gap-2 font-medium text-foreground',
              isErrorState && 'text-destructive'
            )}
          >
            <span
              aria-hidden
              className={cn(
                'size-1.5 rounded-full',
                streamStatus === 'Playing'
                  ? 'bg-positive'
                  : isErrorState
                    ? 'bg-destructive'
                    : 'bg-muted-foreground/60'
              )}
            />
            {streamStatus}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {displayRetries > 0 && (
            <span className="font-mono">Retry {displayRetries}/{MAX_RETRIES}</span>
          )}
          {lastError && !isErrorState && (
            <span className="max-w-48 truncate text-destructive" title={lastError}>
              {lastError}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
