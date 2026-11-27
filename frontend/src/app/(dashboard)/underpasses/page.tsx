'use client';

import { useState, useMemo } from 'react';
import { useUnderpasses } from '@/hooks/use-underpasses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { buttonVariants } from '@/components/ui/button';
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
        <h1 className="text-3xl font-medium leading-tight text-foreground">Underpasses</h1>
        <Link href="/underpasses/new" className={buttonVariants({ size: 'lg' })}>
          <Plus strokeWidth={1.5} /> New underpass
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-medium">All underpasses</CardTitle>
              {!isLoading && (
                <span className="font-mono text-xs text-muted-foreground">
                  {filtered.length} of {underpasses?.length ?? 0}
                </span>
              )}
            </div>
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
              />
              <Input
                placeholder="Search"
                aria-label="Search by name, device ID, MAC or zone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 pl-9 text-sm"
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
