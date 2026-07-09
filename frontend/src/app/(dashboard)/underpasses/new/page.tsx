'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateUnderpass } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ArrowLeft, Loader2, Plus } from 'lucide-react';
import Link from 'next/link';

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
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-4">
        <Link href="/underpasses">
          <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <h1 className="text-2xl font-bold">Create Underpass</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Underpass Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={form.underpass_name} onChange={(e) => setForm({ ...form, underpass_name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="device_id">Device ID</Label>
                <Input id="device_id" value={form.device_id} onChange={(e) => setForm({ ...form, device_id: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mac_id">MAC ID</Label>
                <Input id="mac_id" value={form.mac_id} onChange={(e) => setForm({ ...form, mac_id: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="height">Height</Label>
                <Input id="height" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="closing_height">Closing Height</Label>
                <Input id="closing_height" value={form.closing_height} onChange={(e) => setForm({ ...form, closing_height: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rtsp_url">RTSP URL</Label>
                <Input id="rtsp_url" value={form.rtsp_url} onChange={(e) => setForm({ ...form, rtsp_url: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Description</Label>
              <Input id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex gap-2 justify-end">
              <Link href="/underpasses"><Button type="button" variant="outline">Cancel</Button></Link>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}