'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateZone } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader } from '@/components/forms/form-page';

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
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/zones" backLabel="Back to zones" title="New zone" />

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
            <FormActions cancelHref="/zones" submitLabel="Create zone" pending={createZone.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
