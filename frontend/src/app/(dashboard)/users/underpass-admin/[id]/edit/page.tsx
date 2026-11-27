'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useUnderpassList, useUpdateUser } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader, FormPageSkeleton } from '@/components/forms/form-page';

export default function EditUnderpassAdminPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const { data: user, isLoading } = useUser(id);
  const { data: underpasses } = useUnderpassList();
  const updateUser = useUpdateUser();
  const [form, setForm] = useState({ name: '', email: '', mobile_no: '', password: '', underpass_ids: [] as number[] });
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name,
        email: user.email,
        mobile_no: user.mobile_no || '',
        password: '',
        underpass_ids: user.underpasses?.map((u) => u.id) || [],
      });
    }
  }, [user]);

  const toggleUnderpass = (uid: number) => {
    setForm((prev) => ({
      ...prev,
      underpass_ids: prev.underpass_ids.includes(uid)
        ? prev.underpass_ids.filter((i) => i !== uid)
        : [...prev.underpass_ids, uid],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Name is required'); return; }
    try {
      const data: Record<string, unknown> = {
        name: form.name.trim(),
        email: form.email.trim(),
        mobile_no: form.mobile_no || undefined,
        underpass_ids: form.underpass_ids,
      };
      if (form.password) data.password = form.password;
      await updateUser.mutateAsync({ id, data });
      router.push('/users/underpass-admin');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update user');
    }
  };

  if (isLoading) {
    return <FormPageSkeleton />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/users/underpass-admin" backLabel="Back to underpass admins" title="Edit underpass admin" />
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
                <Label htmlFor="password">New password</Label>
                <Input
                  id="password"
                  type="password"
                  aria-describedby="password-hint"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <p id="password-hint" className="text-xs text-muted-foreground">Leave blank to keep the current password</p>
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
            <FormActions cancelHref="/users/underpass-admin" submitLabel="Save" pending={updateUser.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
