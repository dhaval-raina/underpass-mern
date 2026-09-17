'use client';

import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useUsers, useDeleteUser, useToggleUserActive } from '@/hooks/use-underpasses';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/tables/data-table';
import { getUnderpassAdminColumns } from '@/components/tables/underpass-admin-columns';
import { UnderpassAdminDetailsDialog } from '@/components/users/underpass-admin-details-dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AdminUser } from '@/types';
import {
  Plus,
  Search,
  Users,
  ShieldCheck,
  Building2,
  Layers,
  ArrowLeft,
  RotateCw,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export default function UnderpassAdminPage() {
  const { data, isLoading, isError, refetch, isFetching } = useUsers('Underpass');
  const deleteUser = useDeleteUser();
  const toggleActive = useToggleUserActive();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const users = useMemo(() => data?.data || [], [data]);

  // Executive KPI summary metrics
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
                Underpass Admins
              </h1>
              <Badge variant="secondary" className="font-semibold text-xs px-2.5 py-0.5">
                {stats.total} Registered
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Manage zonal and regional administrators with underpass assignments and permissions.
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

          <Link href="/users/underpass-admin/new">
            <Button size="sm" className="h-9 px-4 rounded-xl shadow-sm font-semibold">
              <Plus className="size-4 mr-1.5" /> Add Underpass Admin
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Overview Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Administrators</span>
            <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Users className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.total}</span>
            <span className="text-xs text-muted-foreground">Admins</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1">
            <span className="text-emerald-500 font-semibold">{stats.active}</span> Active accounts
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
            <span className="text-2xl font-bold text-foreground">{stats.activePct}%</span>
            <span className="text-xs text-muted-foreground">({stats.active}/{stats.total})</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            System operational status
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Underpasses Covered</span>
            <div className="size-8 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Building2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.distinctCovered}</span>
            <span className="text-xs text-muted-foreground">Locations</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Unique underpasses mapped
          </div>
        </Card>

        <Card className="p-4 rounded-2xl border-border/70 shadow-xs relative overflow-hidden bg-card/60 backdrop-blur-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Avg. Coverage</span>
            <div className="size-8 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <Layers className="size-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.avgCoverage}</span>
            <span className="text-xs text-muted-foreground">per Admin</span>
          </div>
          <div className="mt-2 text-[11px] text-muted-foreground">
            Assignment distribution
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="rounded-2xl border-border/70 shadow-xs overflow-hidden bg-card/80 backdrop-blur-xs">
        <CardHeader className="p-5 border-b border-border/60">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold text-foreground">
                Underpass Administrator Directory
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Showing {filteredUsers.length} of {users.length} administrators
              </CardDescription>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Search Box */}
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search name, email, underpass..."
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

              {/* Status Segmented Tabs */}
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
              <p className="text-destructive font-medium text-sm">Failed to load underpass administrators</p>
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
                    ? 'No administrators match your active filters.'
                    : 'No underpass administrators found. Create your first admin.'
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Underpass & User Details Inspection Modal */}
      <UnderpassAdminDetailsDialog
        user={selectedUser}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />

      {/* Delete User Confirmation Modal */}
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Delete Administrator"
        description="Are you sure you want to delete this administrator? This action will revoke their access to all assigned underpasses and cannot be undone."
        confirmLabel="Delete User"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
        loading={deleteUser.isPending}
      />
    </div>
  );
}
