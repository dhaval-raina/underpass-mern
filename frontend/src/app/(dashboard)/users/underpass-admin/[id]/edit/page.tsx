'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useUnderpassList, useUpdateUser } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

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
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/users/underpass-admin"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <h1 className="text-3xl font-bold">Edit Underpass Admin</h1>
      </div>
      <Card>
        <CardHeader><CardTitle>User Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile No</Label>
              <Input id="mobile" value={form.mobile_no} onChange={(e) => setForm({ ...form, mobile_no: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">New Password (leave blank to keep current)</Label>
              <Input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Assigned Underpasses</Label>
              <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
                {underpasses?.map((u) => (
                  <label key={u.id} className="flex items-center gap-2 p-1 hover:bg-accent rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.underpass_ids.includes(u.id)}
                      onChange={() => toggleUnderpass(u.id)}
                      className="h-4 w-4"
                    />
                    <span className="text-sm">{u.underpass_name}</span>
                  </label>
                ))}
                {!underpasses?.length && <p className="text-sm text-muted-foreground">No underpasses available</p>}
              </div>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-3 pt-2">
              <Button type="submit" disabled={updateUser.isPending}>
                {updateUser.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update User
              </Button>
              <Link href="/users/underpass-admin"><Button type="button" variant="outline">Cancel</Button></Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
