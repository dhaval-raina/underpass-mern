'use client';

import { useState, useMemo } from 'react';
import { useUnderpasses } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/tables/data-table';
import { columns } from '@/components/tables/underpass-columns';
import { Search, Plus } from 'lucide-react';
import Link from 'next/link';

export default function UnderpassesPage() {
  const { data: underpasses, isLoading } = useUnderpasses();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search) return underpasses || [];
    const q = search.toLowerCase();
    return (underpasses || []).filter(
      (u) =>
        u.underpass_name?.toLowerCase().includes(q) ||
        u.device_id?.toLowerCase().includes(q) ||
        u.mac_id?.toLowerCase().includes(q) ||
        u.zones_id?.name?.toLowerCase().includes(q)
    );
  }, [underpasses, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold">Underpasses</h1>
        <Link href="/underpasses/new">
          <Button><Plus className="mr-2 h-4 w-4" /> New Underpass</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>All Underpasses</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name, device, zone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={filtered} loading={isLoading} />
        </CardContent>
      </Card>
    </div>
  );
}