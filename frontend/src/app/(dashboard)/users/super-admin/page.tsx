'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useUsers, useDeleteUser, useToggleUserActive } from '@/hooks/use-underpasses';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/tables/data-table';
import { getSuperAdminColumns } from '@/components/tables/super-admin-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Plus, Search, ArrowLeft, RotateCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type StatusFilter = 'all' | 'active' | 'inactive';

export default function SuperAdminPage() {
  const { data, isLoading, isError, refetch, isFetching } = useUsers('SuperAdmin');
  const deleteUser = useDeleteUser();
  const toggleActive = useToggleUserActive();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const users = useMemo(() => data?.data || [], [data]);

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.is_active).length;
    const inactive = total - active;
    return {
      total,
      active,
      inactive,
      activePct: total > 0 ? Math.round((active / total) * 100) : 0,
    };
  }, [users]);

  const kpis = [
    { label: 'Super admins', value: stats.total, note: 'accounts' },
    { label: 'Active', value: stats.active, note: `of ${stats.total} (${stats.activePct}%)` },
    { label: 'Inactive', value: stats.inactive, note: `of ${stats.total}` },
  ];

  const filterOptions: { value: StatusFilter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: users.length },
    { value: 'active', label: 'Active', count: stats.active },
    { value: 'inactive', label: 'Inactive', count: stats.inactive },
  ];

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (statusFilter === 'active' && !user.is_active) return false;
      if (statusFilter === 'inactive' && user.is_active) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = user.name.toLowerCase().includes(q);
        const matchesEmail = user.email.toLowerCase().includes(q);
        const matchesMobile = user.mobile_no?.toLowerCase().includes(q) ?? false;
        if (!matchesName && !matchesEmail && !matchesMobile) return false;
      }
      return true;
    });
  }, [users, search, statusFilter]);

  const handleToggleActive = useCallback(async (id: number) => {
    try {
      setTogglingId(id);
      await toggleActive.mutateAsync(id);
      toast.success('User status updated');
    } catch {
      toast.error('Failed to update user status');
    } finally {
      setTogglingId(null);
    }
  }, [toggleActive]);

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      await deleteUser.mutateAsync(deleteId);
      toast.success('Super admin deleted');
      setDeleteId(null);
    } catch {
      toast.error('Failed to delete user');
    }
  };

  const columns = useMemo(
    () =>
      getSuperAdminColumns({
        onToggleActive: handleToggleActive,
        onDeleteUser: (id) => setDeleteId(id),
        isTogglingId: togglingId,
      }),
    [handleToggleActive, togglingId]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/users"
            aria-label="Back to users"
            title="Back to users"
            className={buttonVariants({ variant: 'outline', size: 'icon-lg' })}
          >
            <ArrowLeft strokeWidth={1.5} />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-3xl font-medium leading-tight text-foreground">
                Super admins
              </h1>
              <Badge variant="secondary" className="font-mono">
                {stats.total} total
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-subtle-foreground">
              Accounts with full system access
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Refresh list"
          >
            <RotateCw className={isFetching ? 'animate-spin' : undefined} strokeWidth={1.5} />
            Refresh
          </Button>

          <Link href="/users/super-admin/new" className={buttonVariants({ size: 'lg' })}>
            <Plus strokeWidth={1.5} /> Add super admin
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="space-y-3">
              <div className="text-sm text-subtle-foreground">{kpi.label}</div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-medium leading-none tabular-nums text-foreground">{kpi.value}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">{kpi.note}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-base font-medium text-foreground">
                All super admins
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-muted-foreground">
                Showing {filteredUsers.length} of {users.length} super admins
              </CardDescription>
            </div>

            {/* Search and status filter */}
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-72">
                <Search
                  className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <Input
                  placeholder="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 pl-9 pr-8 text-sm"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors duration-150 ease-ui hover:text-foreground"
                  >
                    <X className="size-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center rounded-lg border border-border bg-muted p-1 text-xs">
                {filterOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStatusFilter(option.value)}
                    className={cn(
                      'cursor-pointer rounded-md px-3 py-1 font-medium transition-colors duration-150 ease-ui',
                      statusFilter === option.value
                        ? 'bg-background text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {option.label}
                    <span className="ml-1.5 font-mono text-muted-foreground">{option.count}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isError ? (
            <div className="px-4 py-16 text-center">
              <p className="text-sm font-medium text-destructive">Couldn&apos;t load super admins</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3">
                Retry
              </Button>
            </div>
          ) : (
            <div className="p-4">
              <DataTable
                columns={columns}
                data={filteredUsers}
                loading={isLoading}
                pageSize={10}
                emptyMessage={
                  search || statusFilter !== 'all'
                    ? 'No super admins match your filters'
                    : 'No super admins yet'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete super admin"
        description="Delete this super admin? This permanently revokes all of their access."
        confirmLabel="Delete super admin"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteUser.isPending}
      />
    </div>
  );
}
