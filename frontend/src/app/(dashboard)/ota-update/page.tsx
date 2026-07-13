'use client';

import { useState, useRef } from 'react';
import { useOtaData, useUploadOta, useResetOta } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Upload, RotateCcw } from 'lucide-react';

export default function OtaUpdatePage() {
  const { data, isLoading, refetch } = useOtaData();
  const uploadOta = useUploadOta();
  const resetOta = useResetOta();
  const fileRef = useRef<HTMLInputElement>(null);

  const [selectedMacs, setSelectedMacs] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const toggleMac = (macId: string) => {
    setSelectedMacs((prev) => prev.includes(macId) ? prev.filter((m) => m !== macId) : [...prev, macId]);
  };

  const handleUpload = async () => {
    if (!file || !selectedMacs.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('mac_ids', JSON.stringify(selectedMacs));
      await uploadOta.mutateAsync(fd);
      setFile(null);
      setSelectedMacs([]);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  const underpasses = data?.underpasses || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Upload className="h-6 w-6" />
        <h1 className="text-3xl font-bold">Underpass OTA Update</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Upload Firmware</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Select Underpasses (by MAC)</p>
            <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
              {underpasses.filter((u) => u.mac_id).map((u) => (
                <label key={u.id} className="flex items-center gap-2 p-1 hover:bg-accent rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedMacs.includes(u.mac_id!)}
                    onChange={() => toggleMac(u.mac_id!)}
                    className="h-4 w-4"
                  />
                  <span className="text-sm flex-1">{u.underpass_name}</span>
                  <Badge variant="outline" className="text-xs font-mono">{u.mac_id}</Badge>
                  <Badge variant={u.ota_status === 0 ? 'default' : 'secondary'} className="text-xs">
                    {u.ota_status === 0 ? 'Pending' : u.ota_status === 1 ? 'Updated' : 'N/A'}
                  </Badge>
                </label>
              ))}
              {!underpasses.some((u) => u.mac_id) && (
                <p className="text-sm text-muted-foreground">No underpasses with MAC IDs configured</p>
              )}
            </div>
          </div>
          <div>
            <input
              ref={fileRef}
              type="file"
              accept=".bin,.hex"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border file:border-input file:bg-background file:text-sm file:font-medium"
            />
          </div>
          <Button onClick={handleUpload} disabled={!file || !selectedMacs.length || uploading}>
            {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Upload & Deploy
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Device Firmware Status</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-3 font-medium">Underpass</th>
                  <th className="pb-3 font-medium">MAC ID</th>
                  <th className="pb-3 font-medium">OTA Status</th>
                  <th className="pb-3 font-medium">Last Updated</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {underpasses.map((u) => (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="py-3 font-medium">{u.underpass_name}</td>
                    <td className="py-3 font-mono text-xs text-muted-foreground">{u.mac_id || '-'}</td>
                    <td className="py-3">
                      <Badge variant={u.ota_status === 1 ? 'default' : 'secondary'}>
                        {u.ota_status === 1 ? 'Updated' : u.ota_status === 0 ? 'Pending' : 'N/A'}
                      </Badge>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {u.ota_updated_at ? new Date(u.ota_updated_at).toLocaleString() : '-'}
                    </td>
                    <td className="py-3">
                      <Button variant="ghost" size="sm" onClick={() => resetOta.mutate(u.id)} disabled={resetOta.isPending}>
                        <RotateCcw className="h-3 w-3 mr-1" /> Reset
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
