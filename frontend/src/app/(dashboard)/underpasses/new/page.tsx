'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateUnderpass } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormActions, FormPageHeader } from '@/components/forms/form-page';
import { toast } from 'sonner';

export default function CreateUnderpassPage() {
  const router = useRouter();
  const create = useCreateUnderpass();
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create.mutateAsync(form);
      toast.success('Underpass created');
      router.push('/underpasses');
    } catch {
      toast.error('Failed to create underpass');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/underpasses" backLabel="Back to underpasses" title="New underpass" />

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
            <FormActions cancelHref="/underpasses" submitLabel="Create underpass" pending={create.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
