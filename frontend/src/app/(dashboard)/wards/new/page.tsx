'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useZones, useCreateWard } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function CreateWardPage() {
  const router = useRouter();
  const { data: zones } = useZones();
  const createWard = useCreateWard();
  const [name, setName] = useState('');
  const [zonesId, setZonesId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required'); return; }
    if (!zonesId) { setError('Zone is required'); return; }
    try {
      await createWard.mutateAsync({ name: name.trim(), zones_id: Number(zonesId) });
      router.push('/wards');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create ward');
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/wards"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <h1 className="text-3xl font-bold">Add New Ward</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Ward Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="zone">Zone</Label>
              <select
                id="zone"
                value={zonesId}
                onChange={(e) => { setZonesId(e.target.value); setError(''); }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Select a zone</option>
                {zones?.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Ward Name</Label>
              <Input id="name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="Enter ward name" />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={createWard.isPending}>
                {createWard.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Ward
              </Button>
              <Link href="/wards"><Button type="button" variant="outline">Cancel</Button></Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
