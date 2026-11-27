'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useZone, useUpdateZone } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader, FormPageSkeleton } from '@/components/forms/form-page';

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
    return <FormPageSkeleton />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/zones" backLabel="Back to zones" title="Edit zone" />

      <Card>
        <CardHeader><CardTitle className="text-base font-medium">Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                aria-invalid={error ? true : undefined}
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <FormActions cancelHref="/zones" submitLabel="Save" pending={updateZone.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
