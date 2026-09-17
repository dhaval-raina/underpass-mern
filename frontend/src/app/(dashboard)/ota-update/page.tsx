'use client';

import { useState, useRef, useMemo, useCallback } from 'react';
import { useOtaData, useUploadOta, useResetOta } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getOtaDeviceColumns, OtaDeviceRecord } from '@/components/tables/ota-device-columns';
import {
  Upload,
  RotateCcw,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
  RotateCw,
  X,
  FileCode,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';

export default function OtaUpdatePage() {
  const { data, isLoading, isError, refetch, isFetching } = useOtaData();
  const uploadOta = useUploadOta();
  const resetOta = useResetOta();
  const fileRef = useRef<HTMLInputElement>(null);

  const [selectedMacs, setSelectedMacs] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [underpassSearch, setUnderpassSearch] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'updated' | 'pending'>('all');
  const [resettingId, setResettingId] = useState<number | null>(null);

  const underpasses = useMemo<OtaDeviceRecord[]>(() => {
    return data?.underpasses || [];
  }, [data]);

  // Executive KPI summary metrics
  const stats = useMemo(() => {
    const total = underpasses.length;
    const withMac = underpasses.filter((u) => u.mac_id).length;
    const updated = underpasses.filter((u) => u.ota_status === 1).length;
    const pending = underpasses.filter((u) => u.ota_status === 0).length;
    const updatedPct = withMac > 0 ? Math.round((updated / withMac) * 100) : 0;

    return {
      total,
      withMac,
      updated,
      pending,
      updatedPct,
    };
  }, [underpasses]);

  // Filtered devices for DataTable
  const filteredRecords = useMemo(() => {
    return underpasses.filter((u) => {
      if (statusFilter === 'updated' && u.ota_status !== 1) return false;
      if (statusFilter === 'pending' && u.ota_status !== 0) return false;

      if (tableSearch.trim()) {
        const q = tableSearch.toLowerCase();
        const matchName = u.underpass_name.toLowerCase().includes(q);
        const matchMac = u.mac_id?.toLowerCase().includes(q) ?? false;
        if (!matchName && !matchMac) return false;
      }

      return true;
    });
  }, [underpasses, tableSearch, statusFilter]);

  // Available underpasses for upload selection
  const eligibleUnderpasses = useMemo(() => {
    const list = underpasses.filter((u) => u.mac_id);
    if (!underpassSearch.trim()) return list;
    const q = underpassSearch.toLowerCase();
    return list.filter(
      (u) =>
        u.underpass_name.toLowerCase().includes(q) ||
        (u.mac_id?.toLowerCase().includes(q) ?? false)
    );
  }, [underpasses, underpassSearch]);

  const toggleMac = (macId: string) => {
    setSelectedMacs((prev) =>
      prev.includes(macId) ? prev.filter((m) => m !== macId) : [...prev, macId]
    );
  };

  const handleSelectAllMacs = () => {
    const allMacs = eligibleUnderpasses.map((u) => u.mac_id!);
    if (selectedMacs.length === allMacs.length) {
      setSelectedMacs([]);
    } else {
      setSelectedMacs(allMacs);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select a firmware binary file (.bin, .hex)');
      return;
    }
    if (!selectedMacs.length) {
      toast.error('Select at least one station to deploy');
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('mac_ids', JSON.stringify(selectedMacs));
      await uploadOta.mutateAsync(fd);
      toast.success('Firmware uploaded and deployment queued');
      setFile(null);
      setSelectedMacs([]);
      if (fileRef.current) fileRef.current.value = '';
    } catch {
      toast.error('Failed to upload OTA firmware');
    } finally {
      setUploading(false);
    }
  };

  const handleResetOta = useCallback(
    async (id: number) => {
      try {
        setResettingId(id);
        await resetOta.mutateAsync(id);
        toast.success('OTA status reset successfully');
      } catch {
        toast.error('Failed to reset OTA status');
      } finally {
        setResettingId(null);
      }
    },
    [resetOta]
  );

  const columns = useMemo(
    () =>
      getOtaDeviceColumns({
        onResetOta: handleResetOta,
        isResettingId: resettingId,
      }),
    [handleResetOta, resettingId]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Over-The-Air (OTA) Firmware
            </h1>
            <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5">
              {stats.withMac} Deployable
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Remotely upload, deploy, and monitor binary firmware packages to deployed underpass microcontroller nodes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 px-3 rounded-xl shadow-xs"
            title="Refresh list"
          >
            <RotateCw className={`size-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Firmware Coverage</span>
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <ShieldCheck className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.updatedPct}%</span>
            <span className="text-xs text-muted-foreground">({stats.updated}/{stats.withMac})</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active with latest firmware
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Pending Deployments</span>
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <RotateCcw className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.pending}</span>
            <span className="text-xs text-muted-foreground">Stations</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Awaiting firmware update sync
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Station Fleet</span>
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Building2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.total}</span>
            <span className="text-xs text-muted-foreground">Stations</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            {stats.withMac} configured with MAC hardware
          </div>
        </Card>
      </div>

      {/* Firmware Upload & Deployment Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Upload className="size-5 text-primary" />
            Upload & Deploy Firmware
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Select target underpass stations and upload a compiled binary image to initiate OTA flashing.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-5">
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Left 2 Cols: Target Stations Selector */}
              <div className="md:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    Target Stations ({selectedMacs.length} selected)
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleSelectAllMacs}
                    className="text-xs text-primary"
                  >
                    {selectedMacs.length === eligibleUnderpasses.length ? 'Deselect All' : 'Select All'}
                  </Button>
                </div>

                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-muted-foreground" />
                  <Input
                    placeholder="Search deployable stations..."
                    value={underpassSearch}
                    onChange={(e) => setUnderpassSearch(e.target.value)}
                    className="h-8 text-xs pl-8 pr-3 rounded-lg mb-2"
                  />
                </div>

                <div className="max-h-44 overflow-y-auto border border-border/70 rounded-xl p-2 space-y-1 bg-background/50">
                  {eligibleUnderpasses.map((u) => {
                    const isSelected = selectedMacs.includes(u.mac_id!);
                    return (
                      <label
                        key={u.id}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors text-xs ${
                          isSelected ? 'bg-primary/10 border border-primary/20' : 'hover:bg-muted/50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleMac(u.mac_id!)}
                            className="size-4 rounded border-gray-300 text-primary cursor-pointer"
                          />
                          <span className="font-medium text-foreground truncate">{u.underpass_name}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className="font-mono text-[10px] px-2 py-0">
                            {u.mac_id}
                          </Badge>
                          <Badge
                            variant={u.ota_status === 1 ? 'default' : 'secondary'}
                            className="text-[10px] px-2 py-0"
                          >
                            {u.ota_status === 1 ? 'Updated' : 'Pending'}
                          </Badge>
                        </div>
                      </label>
                    );
                  })}
                  {!eligibleUnderpasses.length && (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      No matching MAC stations found.
                    </p>
                  )}
                </div>
              </div>

              {/* Right Col: File Uploader & Deploy Button */}
              <div className="space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FileCode className="size-3.5 text-primary" /> Firmware Binary (.bin, .hex)
                  </span>
                  <div className="border-2 border-dashed border-border/80 hover:border-primary/50 rounded-xl p-4 text-center bg-muted/20 transition-colors">
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".bin,.hex"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="ota-file-upload"
                    />
                    <label htmlFor="ota-file-upload" className="cursor-pointer block">
                      <Upload className="size-6 text-muted-foreground mx-auto mb-1 stroke-1" />
                      <span className="text-xs font-medium text-foreground block truncate">
                        {file ? file.name : 'Choose firmware file'}
                      </span>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        Max 16 MB • .bin or .hex
                      </span>
                    </label>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={!file || !selectedMacs.length || uploading}
                  className="w-full h-9 rounded-xl font-semibold shadow-xs"
                >
                  {uploading && <Loader2 className="size-4 mr-2 animate-spin" />}
                  Deploy to {selectedMacs.length} Station{selectedMacs.length !== 1 ? 's' : ''}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Firmware Status Table Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Device Firmware Fleet Status
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredRecords.length} of {underpasses.length} underpass devices
              </CardDescription>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search underpass or MAC..."
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="h-9 text-xs pl-9 pr-8 rounded-xl bg-background/80"
                />
                {tableSearch && (
                  <button
                    type="button"
                    onClick={() => setTableSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Status Tabs */}
              <div className="inline-flex items-center p-1 rounded-xl bg-muted/60 border border-border/60 text-xs">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All ({underpasses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('updated')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    statusFilter === 'updated'
                      ? 'bg-background text-emerald-600 dark:text-emerald-400 shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Updated ({stats.updated})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('pending')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    statusFilter === 'pending'
                      ? 'bg-background text-amber-600 dark:text-amber-400 shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Pending ({stats.pending})
                </button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isError ? (
            <div className="text-center py-16 px-4">
              <p className="text-destructive font-medium text-sm">Failed to load firmware status</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3 rounded-xl">
                Retry
              </Button>
            </div>
          ) : (
            <div className="p-4">
              <DataTable
                columns={columns}
                data={filteredRecords}
                loading={isLoading}
                pageSize={10}
                emptyMessage={
                  tableSearch || statusFilter !== 'all'
                    ? 'No device firmware records match your filter.'
                    : 'No underpasses found.'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
