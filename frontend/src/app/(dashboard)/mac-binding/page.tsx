'use client';

import { useState } from 'react';
import { useMacBinding, useBindMac, useRemoveMacBinding, useDeleteMacDevice } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Link2, Unlink, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function MacBindingPage() {
  const { data, isLoading, refetch } = useMacBinding();
  const bindMac = useBindMac();
  const removeBinding = useRemoveMacBinding();
  const deleteMacDevice = useDeleteMacDevice();

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [macId, setMacId] = useState('');
  const [error, setError] = useState('');
  const [removeId, setRemoveId] = useState<number | null>(null);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]);
  };

  const handleBind = async () => {
    if (!selectedIds.length) { setError('Select at least one underpass'); return; }
    if (!macId.trim()) { setError('MAC ID is required'); return; }
    setError('');
    try {
      await bindMac.mutateAsync({ underpass_ids: selectedIds, mac_id: macId.trim() });
      setSelectedIds([]);
      setMacId('');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to bind MAC');
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  const underpasses = data?.underpasses || [];
  const macdevices = data?.macdevices || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link2 className="h-6 w-6" />
        <h1 className="text-3xl font-bold">Underpass Device MAC Binding</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Bind MAC to Underpass(es)</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Select Underpasses</Label>
            <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
              {underpasses.map((u) => (
                <label key={u.id} className="flex items-center gap-2 p-1 hover:bg-accent rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(u.id)}
                    onChange={() => toggleSelect(u.id)}
                    className="h-4 w-4"
                  />
                  <span className="text-sm flex-1">{u.underpass_name}</span>
                  <Badge variant="outline" className="text-xs font-mono">{u.mac_id || 'No MAC'}</Badge>
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="mac_id">MAC ID</Label>
            <Input id="mac_id" value={macId} onChange={(e) => setMacId(e.target.value)} placeholder="e.g. AB:CD:EF:01:23:45" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button onClick={handleBind} disabled={bindMac.isPending}>
            {bindMac.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Bind MAC
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Bound MAC Devices</CardTitle></CardHeader>
        <CardContent>
          {!macdevices.length ? (
            <p className="text-muted-foreground text-center py-4">No MAC devices registered.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 font-medium">MAC Address</th>
                    <th className="pb-3 font-medium">Assigned To</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {macdevices.map((dev) => {
                    const assigned = underpasses.filter((u) => u.mac_id === dev.mac_address);
                    return (
                      <tr key={dev.id} className="border-b last:border-0">
                        <td className="py-3 font-mono text-xs">{dev.mac_address}</td>
                        <td className="py-3">{assigned.map((u) => u.underpass_name).join(', ') || 'Unassigned'}</td>
                        <td className="py-3 flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => removeBinding.mutate({ mac_id: dev.mac_address })} title="Remove binding">
                            <Unlink className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteMacDevice.mutate(dev.id)} title="Delete device">
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
