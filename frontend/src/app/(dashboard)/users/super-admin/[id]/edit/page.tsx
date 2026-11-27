'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useUpdateUser } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader, FormPageSkeleton } from '@/components/forms/form-page';

export default function EditSuperAdminPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const { data: user, isLoading } = useUser(id);
  const updateUser = useUpdateUser();
  const [form, setForm] = useState({ name: '', email: '', mobile_no: '', password: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) setForm({ name: user.name, email: user.email, mobile_no: user.mobile_no || '', password: '' });
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Name is required'); return; }
    try {
      const data: Record<string, unknown> = { name: form.name.trim(), email: form.email.trim(), mobile_no: form.mobile_no || undefined };
      if (form.password) data.password = form.password;
      await updateUser.mutateAsync({ id, data });
      router.push('/users/super-admin');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update user');
    }
  };

  if (isLoading) {
    return <FormPageSkeleton />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/users/super-admin" backLabel="Back to super admins" title="Edit super admin" />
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
            {error && <p className="text-sm text-destructive">{error}</p>}
            <FormActions cancelHref="/users/super-admin" submitLabel="Save" pending={updateUser.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
