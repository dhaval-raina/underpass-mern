'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useWard, useZones, useUpdateWard } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader, FormPageSkeleton, selectClassName } from '@/components/forms/form-page';

export default function EditWardPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const { data: ward, isLoading } = useWard(id);
  const { data: zones } = useZones();
  const updateWard = useUpdateWard();
  const [name, setName] = useState('');
  const [zonesId, setZonesId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (ward) {
      setName(ward.name);
      setZonesId(String(ward.zones_id));
    }
  }, [ward]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required'); return; }
    if (!zonesId) { setError('Zone is required'); return; }
    try {
      await updateWard.mutateAsync({ id, data: { name: name.trim(), zones_id: Number(zonesId) } });
      router.push('/wards');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update ward');
    }
  };

  if (isLoading) {
    return <FormPageSkeleton />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/wards" backLabel="Back to wards" title="Edit ward" />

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
            <FormActions cancelHref="/wards" submitLabel="Save" pending={updateWard.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
