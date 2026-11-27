'use client';

import { useState, useRef, useMemo, useCallback } from 'react';
import { useOtaData, useUploadOta, useResetOta } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getOtaDeviceColumns, OtaDeviceRecord } from '@/components/tables/ota-device-columns';
import { Upload, Loader2, Search, RotateCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'updated', label: 'Updated' },
  { value: 'pending', label: 'Pending' },
] as const;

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

  // Stats across every underpass returned by /api/ota (not paginated)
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

  const kpis = [
    { label: 'Firmware updated', value: `${stats.updatedPct}%`, note: `${stats.updated} of ${stats.withMac} with a MAC` },
    { label: 'Updates pending', value: stats.pending, note: `of ${stats.total}` },
    { label: 'Underpasses', value: stats.total, note: `${stats.withMac} with a MAC` },
  ];

  const tabCounts: Record<(typeof STATUS_TABS)[number]['value'], number> = {
    all: underpasses.length,
    updated: stats.updated,
    pending: stats.pending,
  };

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
      toast.error('Choose a firmware file (.bin or .hex)');
      return;
    }
    if (!selectedMacs.length) {
      toast.error('Select at least one underpass');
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
      toast.error('Failed to upload firmware');
    } finally {
      setUploading(false);
    }
  };

  const handleResetOta = useCallback(
    async (id: number) => {
      try {
        setResettingId(id);
        await resetOta.mutateAsync(id);
        toast.success('OTA status reset');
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
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-medium leading-tight text-foreground">OTA update</h1>
            <Badge variant="secondary" className="font-mono">
              {stats.withMac} deployable
            </Badge>
          </div>
          <p className="text-sm text-subtle-foreground">Upload firmware to underpass controllers</p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="lg" onClick={() => refetch()} disabled={isFetching} title="Refresh">
            <RotateCw className={cn(isFetching && 'animate-spin')} strokeWidth={1.5} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="space-y-3">
              <div className="text-sm text-subtle-foreground">{kpi.label}</div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-medium leading-none tabular-nums text-foreground">{kpi.value}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{kpi.note}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Upload and deploy */}
      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="text-base font-medium text-foreground">Deploy firmware</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Choose underpasses, then upload a .bin or .hex image
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleUpload}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Target underpasses */}
              <div className="space-y-2 md:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium text-foreground">Underpasses</span>
                    <span className="font-mono text-xs text-muted-foreground">{selectedMacs.length} selected</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleSelectAllMacs}
                    className="text-subtle-foreground"
                  >
                    {selectedMacs.length === eligibleUnderpasses.length ? 'Deselect all' : 'Select all'}
                  </Button>
                </div>

                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                  <Input
                    placeholder="Search"
                    value={underpassSearch}
                    onChange={(e) => setUnderpassSearch(e.target.value)}
                    className="h-8 pl-8 pr-3 text-sm"
                  />
                </div>

                <div className="max-h-44 space-y-0.5 overflow-y-auto rounded-lg border border-border p-1">
                  {eligibleUnderpasses.map((u) => {
                    const isSelected = selectedMacs.includes(u.mac_id!);
                    return (
                      <label
                        key={u.id}
                        className={cn(
                          'flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-2 text-sm transition-colors duration-150 ease-ui',
                          isSelected ? 'bg-muted' : 'hover:bg-muted/60'
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleMac(u.mac_id!)}
                            className="size-4 shrink-0 cursor-pointer rounded accent-brand"
                          />
                          <span className="truncate text-foreground">{u.underpass_name}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-4">
                          <span className="font-mono text-xs text-muted-foreground">{u.mac_id}</span>
                          <span
                            className={cn(
                              'inline-flex w-20 items-center gap-1.5 text-xs',
                              u.ota_status === 1 ? 'text-foreground' : 'text-muted-foreground'
                            )}
                          >
                            <span
                              className={cn(
                                'size-1.5 rounded-full',
                                u.ota_status === 1 ? 'bg-positive' : 'bg-muted-foreground/60'
                              )}
                            />
                            {u.ota_status === 1 ? 'Updated' : 'Pending'}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                  {!eligibleUnderpasses.length && (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No underpasses with a MAC found
                    </p>
                  )}
                </div>
              </div>

              {/* File and deploy */}
              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-foreground">Firmware file</span>
                  <div className="rounded-lg border border-dashed border-input text-center transition-colors duration-150 ease-ui hover:bg-muted/60">
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".bin,.hex"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="hidden"
                      id="ota-file-upload"
                    />
                    <label htmlFor="ota-file-upload" className="block cursor-pointer space-y-1 p-4">
                      <Upload className="mx-auto size-4 text-muted-foreground" strokeWidth={1.5} />
                      <span className="block truncate text-sm text-foreground">
                        {file ? file.name : 'Choose file'}
                      </span>
                      <span className="block font-mono text-xs text-muted-foreground">
                        Max 16 MB, .bin or .hex
                      </span>
                    </label>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={!file || !selectedMacs.length || uploading}
                  className="w-full"
                >
                  {uploading && <Loader2 className="animate-spin" strokeWidth={1.5} />}
                  Deploy to {selectedMacs.length} underpass{selectedMacs.length !== 1 ? 'es' : ''}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Firmware status table */}
      <Card>
        <CardHeader className="border-b border-border">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <CardTitle className="text-base font-medium text-foreground">Devices</CardTitle>
              <CardDescription className="font-mono text-xs text-muted-foreground">
                {filteredRecords.length} of {underpasses.length}
              </CardDescription>
            </div>

            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
                <Input
                  placeholder="Search"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="h-9 pl-9 pr-8 text-sm"
                />
                {tableSearch && (
                  <button
                    type="button"
                    onClick={() => setTableSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors duration-150 ease-ui hover:text-foreground"
                  >
                    <X className="size-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>

              {/* Status filter */}
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5 text-sm">
                {STATUS_TABS.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setStatusFilter(tab.value)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 transition-colors duration-150 ease-ui',
                        active
                          ? 'bg-background text-foreground ring-1 ring-border'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {tab.label}
                      <span className="font-mono text-xs text-muted-foreground">{tabCounts[tab.value]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isError ? (
            <div className="px-4 py-16 text-center">
              <p className="text-sm font-medium text-destructive">Couldn&apos;t load firmware status</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3">
                Retry
              </Button>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={filteredRecords}
              loading={isLoading}
              pageSize={10}
              emptyMessage={
                tableSearch || statusFilter !== 'all'
                  ? 'No devices match your filters'
                  : 'No underpasses found'
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
