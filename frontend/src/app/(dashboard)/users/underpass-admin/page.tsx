'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useUsers, useDeleteUser, useToggleUserActive } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2, Loader2, ArrowLeft, ToggleLeft, ToggleRight } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function UnderpassAdminPage() {
  const { data, isLoading, isError, refetch } = useUsers('Underpass');
  const deleteUser = useDeleteUser();
  const toggleActive = useToggleUserActive();
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const users = data?.data || [];

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (isError) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load users</p>
        <Button onClick={() => refetch()} variant="outline" className="mt-4">Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/users"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
          <h1 className="text-3xl font-bold">Underpass Admins</h1>
        </div>
        <Link href="/users/underpass-admin/new">
          <Button><Plus className="mr-2 h-4 w-4" />Add Underpass Admin</Button>
        </Link>
      </div>

      <Card>
        <CardHeader><CardTitle>Underpass Admin Users</CardTitle></CardHeader>
        <CardContent>
          {!users.length ? (
            <p className="text-muted-foreground text-center py-8">No underpass admin users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Email</th>
                    <th className="pb-3 font-medium">Mobile</th>
                    <th className="pb-3 font-medium">Underpasses</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{user.name}</td>
                      <td className="py-3 text-muted-foreground">{user.email}</td>
                      <td className="py-3 text-muted-foreground">{user.mobile_no || '-'}</td>
                      <td className="py-3 text-muted-foreground">
                        {user.underpasses?.map((u) => u.underpass_name).join(', ') || '-'}
                      </td>
                      <td className="py-3">
                        <Badge variant={user.is_active ? 'default' : 'secondary'}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Button variant="ghost" size="icon" onClick={() => toggleActive.mutate(user.id)} title="Toggle active">
                          {user.is_active ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                        </Button>
                        <Link href={`/users/underpass-admin/${user.id}/edit`}>
                          <Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>
                        </Link>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(user.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => { if (!open) setDeleteId(null); }}
        title="Delete User"
        description="Are you sure? This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => { if (deleteId) deleteUser.mutate(deleteId); setDeleteId(null); }}
        loading={deleteUser.isPending}
      />
    </div>
  );
}
