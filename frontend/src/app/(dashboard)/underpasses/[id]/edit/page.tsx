'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUnderpass, useUpdateUnderpass } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormActions, FormPageHeader, FormPageSkeleton } from '@/components/forms/form-page';
import { toast } from 'sonner';

export default function EditUnderpassPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { data: underpass, isLoading } = useUnderpass(id);
  const update = useUpdateUnderpass();
  const [form, setForm] = useState({
    underpass_name: '',
    device_id: '',
    mac_id: '',
    address: '',
    height: '',
    closing_height: '',
    rtsp_url: '',
    description: '',
  });

  useEffect(() => {
    if (underpass) {
      setForm({
        underpass_name: underpass.underpass_name || '',
        device_id: underpass.device_id || '',
        mac_id: underpass.mac_id || '',
        address: underpass.address || '',
        height: underpass.height || '',
        closing_height: underpass.closing_height || '',
        rtsp_url: underpass.rtsp_url || '',
        description: underpass.description || '',
      });
    }
  }, [underpass]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await update.mutateAsync({ id, data: form });
      toast.success('Underpass updated');
      router.push(`/underpasses/${id}`);
    } catch {
      toast.error('Failed to update underpass');
    }
  };

  if (isLoading) {
    return <FormPageSkeleton />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref={`/underpasses/${id}`} backLabel="Back to underpass" title="Edit underpass" />

      <Card>
        <CardHeader><CardTitle className="text-base font-medium">Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={form.underpass_name} onChange={(e) => setForm({ ...form, underpass_name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="device_id">Device ID</Label>
                <Input id="device_id" className="font-mono" value={form.device_id} onChange={(e) => setForm({ ...form, device_id: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mac_id">MAC ID</Label>
                <Input id="mac_id" className="font-mono" value={form.mac_id} onChange={(e) => setForm({ ...form, mac_id: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="height">Height</Label>
                <Input id="height" className="font-mono" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="closing_height">Closing height</Label>
                <Input id="closing_height" className="font-mono" value={form.closing_height} onChange={(e) => setForm({ ...form, closing_height: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rtsp_url">RTSP URL</Label>
                <Input id="rtsp_url" value={form.rtsp_url} onChange={(e) => setForm({ ...form, rtsp_url: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <FormActions cancelHref={`/underpasses/${id}`} submitLabel="Save" pending={update.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
