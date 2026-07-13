'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateZone } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function CreateZonePage() {
  const router = useRouter();
  const createZone = useCreateZone();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required'); return; }
    try {
      await createZone.mutateAsync({ name: name.trim() });
      router.push('/zones');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create zone');
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/zones"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <h1 className="text-3xl font-bold">Add New Zone</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Zone Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Zone Name</Label>
              <Input id="name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="Enter zone name" />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={createZone.isPending}>
                {createZone.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Zone
              </Button>
              <Link href="/zones"><Button type="button" variant="outline">Cancel</Button></Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
