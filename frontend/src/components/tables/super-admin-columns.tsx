'use client';

import { ColumnDef } from '@tanstack/react-table';
import { AdminUser } from '@/types';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import {
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Mail,
  Phone,
  Shield,
  Copy,
  Check,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { getAvatarColors, getInitials } from '@/components/users/underpass-admin-details-dialog';

interface SuperAdminColumnsProps {
  onToggleActive: (id: number) => void;
  onDeleteUser: (id: number) => void;
  isTogglingId?: number | null;
}

function CopyableEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Email copied');
  };

  return (
    <div className="flex items-center gap-1.5 group/email max-w-[220px]">
      <Mail className="size-3 text-muted-foreground shrink-0" />
      <span className="truncate text-xs text-muted-foreground font-mono" title={email}>
        {email}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="opacity-0 group-hover/email:opacity-100 transition-opacity p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
        title="Copy email"
      >
        {copied ? <Check className="size-2.5 text-emerald-500" /> : <Copy className="size-2.5" />}
      </button>
    </div>
  );
}

export function getSuperAdminColumns({
  onToggleActive,
  onDeleteUser,
  isTogglingId,
}: SuperAdminColumnsProps): ColumnDef<AdminUser>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Super Administrator',
      cell: ({ row }) => {
        const user = row.original;
        const gradient = getAvatarColors(user.name, user.id);
        const initials = getInitials(user.name);

        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <div
              className={`size-9 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-xs font-bold shadow-xs shrink-0 select-none`}
            >
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-foreground truncate">
                {user.name}
              </span>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Shield className="size-3 text-amber-500" /> Super Admin • ID #{user.id}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'email',
      header: 'Contact Details',
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex flex-col gap-1 min-w-[180px]">
            <CopyableEmail email={user.email} />
            {user.mobile_no ? (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                <Phone className="size-3 text-muted-foreground shrink-0" />
                <span>{user.mobile_no}</span>
              </div>
            ) : (
              <span className="text-[11px] text-muted-foreground/60 italic pl-4.5">No phone</span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => {
        const user = row.original;
        const isToggling = isTogglingId === user.id;

        return (
          <button
            type="button"
            onClick={() => onToggleActive(user.id)}
            disabled={isToggling}
            className="group flex items-center gap-2 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full px-1 py-0.5"
            title="Click to toggle status"
          >
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-all ${
                user.is_active
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 group-hover:bg-emerald-500/20'
                  : 'bg-muted/60 text-muted-foreground border-border group-hover:bg-muted'
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  user.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground'
                }`}
              />
              {user.is_active ? 'Active' : 'Inactive'}
            </span>
          </button>
        );
      },
    },
    {
      id: 'actions',
      header: () => <span className="text-right block pr-2">Actions</span>,
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center justify-end gap-1 pr-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onToggleActive(user.id)}
              className="hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
              title={user.is_active ? 'Deactivate user' : 'Activate user'}
            >
              {user.is_active ? (
                <ToggleRight className="size-4 text-emerald-500" />
              ) : (
                <ToggleLeft className="size-4 text-muted-foreground" />
              )}
            </Button>
            <Link href={`/users/super-admin/${user.id}/edit`}>
              <Button
                variant="ghost"
                size="icon-xs"
                className="hover:bg-accent transition-colors"
                title="Edit user"
              >
                <Pencil className="size-3.5" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => onDeleteUser(user.id)}
              className="hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
              title="Delete user"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];
}
