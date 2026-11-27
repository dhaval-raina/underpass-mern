'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateUser, useUnderpassList } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader } from '@/components/forms/form-page';

export default function CreateUnderpassAdminPage() {
  const router = useRouter();
  const { data: underpasses } = useUnderpassList();
  const createUser = useCreateUser();
  const [form, setForm] = useState({ name: '', email: '', mobile_no: '', password: '', underpass_ids: [] as number[] });
  const [error, setError] = useState('');

  const toggleUnderpass = (id: number) => {
    setForm((prev) => ({
      ...prev,
      underpass_ids: prev.underpass_ids.includes(id)
        ? prev.underpass_ids.filter((i) => i !== id)
        : [...prev.underpass_ids, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Name, email, and password are required');
      return;
    }
    if (!form.underpass_ids.length) { setError('Select at least one underpass'); return; }
    try {
      await createUser.mutateAsync({ ...form, role: 'Underpass' });
      router.push('/users/underpass-admin');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create user');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/users/underpass-admin" backLabel="Back to underpass admins" title="New underpass admin" />
      <Card>
        <CardHeader><CardTitle className="text-base font-medium">Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile number</Label>
                <Input id="mobile" value={form.mobile_no} onChange={(e) => setForm({ ...form, mobile_no: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <Label id="underpasses-label">Assigned underpasses</Label>
                <span className="font-mono text-xs text-muted-foreground">{form.underpass_ids.length} selected</span>
              </div>
              <div
                role="group"
                aria-labelledby="underpasses-label"
                className="max-h-48 space-y-0.5 overflow-y-auto rounded-lg border border-input p-1"
              >
                {underpasses?.map((u) => (
                  <label
                    key={u.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 transition-colors duration-150 ease-ui hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={form.underpass_ids.includes(u.id)}
                      onChange={() => toggleUnderpass(u.id)}
                      className="size-4 accent-brand"
                    />
                    <span className="text-sm text-foreground">{u.underpass_name}</span>
                  </label>
                ))}
                {!underpasses?.length && <p className="px-2 py-1.5 text-sm text-muted-foreground">No underpasses available</p>}
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <FormActions cancelHref="/users/underpass-admin" submitLabel="Create underpass admin" pending={createUser.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
