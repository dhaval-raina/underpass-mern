'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useUsers, useDeleteUser, useToggleUserActive } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getSuperAdminColumns } from '@/components/tables/super-admin-columns';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Plus,
  Search,
  Shield,
  ShieldCheck,
  ArrowLeft,
  RotateCw,
  X,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';

export default function SuperAdminPage() {
  const { data, isLoading, isError, refetch, isFetching } = useUsers('SuperAdmin');
  const deleteUser = useDeleteUser();
  const toggleActive = useToggleUserActive();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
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
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/users">
            <Button variant="outline" size="icon" className="rounded-xl shadow-xs">
              <ArrowLeft className="size-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Super Admins
              </h1>
              <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5">
                {stats.total} Total
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Manage system-wide super administrators with unrestricted management privileges.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 px-3 rounded-xl shadow-xs"
            title="Refresh list"
          >
            <RotateCw className={`size-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Link href="/users/super-admin/new">
            <Button size="sm" className="h-9 px-4 rounded-xl shadow-sm font-semibold">
              <Plus className="size-4 mr-1.5" /> Add Super Admin
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Super Admins</span>
            <div className="size-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Shield className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.total}</span>
            <span className="text-xs text-muted-foreground">Administrators</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Full root permissions
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Active Operational</span>
            <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <ShieldCheck className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.active}</span>
            <span className="text-xs text-muted-foreground">Active ({stats.activePct}%)</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active security credentials
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Inactive / Suspended</span>
            <div className="size-8 rounded-xl bg-muted text-muted-foreground flex items-center justify-center">
              <Users className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.inactive}</span>
            <span className="text-xs text-muted-foreground">Inactive</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Access revoked or suspended
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Super Administrator Directory
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredUsers.length} of {users.length} super administrators
              </CardDescription>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search name, email, phone..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 text-xs pl-9 pr-8 rounded-xl bg-background/80"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center p-1 rounded-xl bg-muted/60 border border-border/60 text-xs">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All ({users.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('active')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    statusFilter === 'active'
                      ? 'bg-background text-emerald-600 dark:text-emerald-400 shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Active ({stats.active})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('inactive')}
                  className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    statusFilter === 'inactive'
                      ? 'bg-background text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Inactive ({stats.inactive})
                </button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isError ? (
            <div className="text-center py-16 px-4">
              <p className="text-destructive font-medium text-sm">Failed to load super administrators</p>
              <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-3 rounded-xl">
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
                    ? 'No super administrators match your active filters.'
                    : 'No super administrators found. Create your first super admin.'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete Super Administrator"
        description="Are you sure you want to delete this super administrator? This will permanently revoke all access."
        confirmLabel="Delete User"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteUser.isPending}
      />
    </div>
  );
}
