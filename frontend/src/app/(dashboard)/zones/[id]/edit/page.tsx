'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useZone, useUpdateZone } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function EditZonePage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const { data: zone, isLoading } = useZone(id);
  const updateZone = useUpdateZone();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (zone) setName(zone.name);
  }, [zone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required'); return; }
    try {
      await updateZone.mutateAsync({ id, data: { name: name.trim() } });
      router.push('/zones');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update zone');
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/zones"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <h1 className="text-3xl font-bold">Edit Zone</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Zone Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Zone Name</Label>
              <Input id="name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={updateZone.isPending}>
                {updateZone.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Zone
              </Button>
              <Link href="/zones"><Button type="button" variant="outline">Cancel</Button></Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
