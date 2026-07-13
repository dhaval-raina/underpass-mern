'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useZones, useDeleteZone } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function ZonesPage() {
  const { data: zones, isLoading, isError, refetch } = useZones();
  const deleteZone = useDeleteZone();
  const [deleteId, setDeleteId] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load zones</p>
        <Button onClick={() => refetch()} variant="outline" className="mt-4">Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Zones</h1>
        <Link href="/zones/new">
          <Button><Plus className="mr-2 h-4 w-4" />Add New Zone</Button>
        </Link>
      </div>

      <Card>
        <CardHeader><CardTitle>Zone List</CardTitle></CardHeader>
        <CardContent>
          {!zones?.length ? (
            <p className="text-muted-foreground text-center py-8">No zones found. Create your first zone.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 font-medium">ID</th>
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Created</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((zone) => (
                    <tr key={zone.id} className="border-b last:border-0">
                      <td className="py-3">{zone.id}</td>
                      <td className="py-3 font-medium">{zone.name}</td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(zone.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <Link href={`/zones/${zone.id}/edit`}>
                          <Button variant="ghost" size="icon"><Pencil className="h-4 w-4" /></Button>
                        </Link>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(zone.id)}>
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
        title="Delete Zone"
        description="Are you sure? This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (deleteId) deleteZone.mutate(deleteId);
          setDeleteId(null);
        }}
        loading={deleteZone.isPending}
      />
    </div>
  );
}
