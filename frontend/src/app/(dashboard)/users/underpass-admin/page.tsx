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
import { getUnderpassAdminColumns } from '@/components/tables/underpass-admin-columns';
import { UnderpassAdminDetailsDialog } from '@/components/users/underpass-admin-details-dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AdminUser } from '@/types';
import { Plus, Search, ArrowLeft, RotateCw, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type StatusFilter = 'all' | 'active' | 'inactive';

export default function UnderpassAdminPage() {
  const { data, isLoading, isError, refetch, isFetching } = useUsers('Underpass');
  const deleteUser = useDeleteUser();
  const toggleActive = useToggleUserActive();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const users = useMemo(() => data?.data || [], [data]);

  // Summary metrics
  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.is_active).length;
    const inactive = total - active;

    // Distinct underpasses covered
    const underpassIdSet = new Set<number>();
    let totalAssignments = 0;
    users.forEach((u) => {
      u.underpasses?.forEach((up) => {
        underpassIdSet.add(up.id);
        totalAssignments++;
      });
    });

    const avgCoverage = total > 0 ? (totalAssignments / total).toFixed(1) : '0';

    return {
      total,
      active,
      inactive,
      distinctCovered: underpassIdSet.size,
      avgCoverage,
      activePct: total > 0 ? Math.round((active / total) * 100) : 0,
    };
  }, [users]);

  const kpis: { label: string; value: string | number; note: string }[] = [
    { label: 'Underpass admins', value: stats.total, note: `${stats.active} active` },
    { label: 'Active', value: `${stats.activePct}%`, note: `${stats.active} of ${stats.total}` },
    { label: 'Underpasses covered', value: stats.distinctCovered, note: 'distinct' },
    { label: 'Underpasses per admin', value: stats.avgCoverage, note: 'average' },
  ];

  const filterOptions: { value: StatusFilter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: users.length },
    { value: 'active', label: 'Active', count: stats.active },
    { value: 'inactive', label: 'Inactive', count: stats.inactive },
  ];

  // Filtered dataset for DataTable
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      // Status filter
      if (statusFilter === 'active' && !user.is_active) return false;
      if (statusFilter === 'inactive' && user.is_active) return false;

      // Search query across name, email, mobile, and assigned underpass names
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = user.name.toLowerCase().includes(q);
        const matchesEmail = user.email.toLowerCase().includes(q);
        const matchesMobile = user.mobile_no?.toLowerCase().includes(q) ?? false;
        const matchesUnderpass = user.underpasses?.some((u) =>
          u.underpass_name.toLowerCase().includes(q)
        ) ?? false;

        if (!matchesName && !matchesEmail && !matchesMobile && !matchesUnderpass) {
          return false;
        }
      }

      return true;
    });
  }, [users, search, statusFilter]);

  const handleViewUser = useCallback((user: AdminUser) => {
    setSelectedUser(user);
    setDetailsOpen(true);
  }, []);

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
      toast.success('Admin user deleted');
      setDeleteId(null);
    } catch {
      toast.error('Failed to delete user');
    }
  };

  const columns = useMemo(
    () =>
      getUnderpassAdminColumns({
        onViewUser: handleViewUser,
        onToggleActive: handleToggleActive,
        onDeleteUser: (id) => setDeleteId(id),
        isTogglingId: togglingId,
      }),
    [handleViewUser, handleToggleActive, togglingId]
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
                Underpass admins
              </h1>
              <Badge variant="secondary" className="font-mono">
                {stats.total} total
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-subtle-foreground">
              Admins and the underpasses assigned to them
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

          <Link href="/users/underpass-admin/new" className={buttonVariants({ size: 'lg' })}>
            <Plus strokeWidth={1.5} /> Add underpass admin
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                All underpass admins
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-muted-foreground">
                Showing {filteredUsers.length} of {users.length} admins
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
              <p className="text-sm font-medium text-destructive">Couldn&apos;t load underpass admins</p>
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
                    ? 'No underpass admins match your filters'
                    : 'No underpass admins yet'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Admin details */}
      <UnderpassAdminDetailsDialog
        user={selectedUser}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete underpass admin"
        description="Delete this admin? They lose access to every assigned underpass. This can't be undone."
        confirmLabel="Delete admin"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteUser.isPending}
      />
    </div>
  );
}
