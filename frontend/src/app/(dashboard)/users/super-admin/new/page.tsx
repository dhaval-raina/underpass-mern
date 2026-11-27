'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateUser } from '@/hooks/use-underpasses';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormActions, FormPageHeader } from '@/components/forms/form-page';

export default function CreateSuperAdminPage() {
  const router = useRouter();
  const createUser = useCreateUser();
  const [form, setForm] = useState({ name: '', email: '', mobile_no: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Name, email, and password are required');
      return;
    }
    try {
      await createUser.mutateAsync({ ...form, role: 'SuperAdmin' });
      router.push('/users/super-admin');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create user');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <FormPageHeader backHref="/users/super-admin" backLabel="Back to super admins" title="New super admin" />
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
            {error && <p className="text-sm text-destructive">{error}</p>}
            <FormActions cancelHref="/users/super-admin" submitLabel="Create super admin" pending={createUser.isPending} />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
