'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useZones, useCreateWard } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader, selectClassName } from '@/components/forms/form-page';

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
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/wards" backLabel="Back to wards" title="New ward" />

      <Card>
        <CardHeader><CardTitle className="text-base font-medium">Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="zone">Zone</Label>
              <select
                id="zone"
                value={zonesId}
                onChange={(e) => { setZonesId(e.target.value); setError(''); }}
                className={selectClassName}
              >
                <option value="">Select a zone</option>
                {zones?.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <FormActions cancelHref="/wards" submitLabel="Create ward" pending={createWard.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
