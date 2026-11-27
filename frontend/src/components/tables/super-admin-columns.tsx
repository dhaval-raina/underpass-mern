'use client';

import { ColumnDef } from '@tanstack/react-table';
import { AdminUser } from '@/types';
import { Button, buttonVariants } from '@/components/ui/button';
import Link from 'next/link';
import { Pencil, Trash2, ToggleLeft, ToggleRight, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { getInitials } from '@/components/users/underpass-admin-details-dialog';
import { cn } from '@/lib/utils';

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
    <div className="group/email flex max-w-56 items-center gap-1">
      <span className="truncate font-mono text-xs text-subtle-foreground" title={email}>
        {email}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="shrink-0 cursor-pointer rounded-md p-0.5 text-muted-foreground opacity-0 transition-opacity duration-150 ease-ui hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover/email:opacity-100"
        title="Copy email"
        aria-label="Copy email"
      >
        {copied ? (
          <Check className="size-4 text-positive" strokeWidth={1.5} />
        ) : (
          <Copy className="size-4" strokeWidth={1.5} />
        )}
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
      header: 'Name',
      cell: ({ row }) => {
        const user = row.original;
        const initials = getInitials(user.name);

        return (
          <div className="flex min-w-48 items-center gap-3">
            <div className="flex size-8 shrink-0 select-none items-center justify-center rounded-lg bg-muted text-xs font-medium text-subtle-foreground">
              {initials}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-foreground">{user.name}</span>
              <span className="font-mono text-xs text-muted-foreground">ID {user.id}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'email',
      header: 'Contact',
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex min-w-44 flex-col gap-1">
            <CopyableEmail email={user.email} />
            {user.mobile_no ? (
              <span className="font-mono text-xs text-muted-foreground">{user.mobile_no}</span>
            ) : (
              <span className="text-xs text-muted-foreground">No phone</span>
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
            className={cn(
              '-mx-1.5 inline-flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-0.5 outline-none transition-colors duration-150 ease-ui hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50',
              user.is_active ? 'text-foreground' : 'text-muted-foreground'
            )}
            title="Toggle status"
          >
            <span
              className={cn('size-1.5 rounded-full', user.is_active ? 'bg-positive' : 'bg-muted-foreground/60')}
            />
            {user.is_active ? 'Active' : 'Inactive'}
          </button>
        );
      },
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onToggleActive(user.id)}
              className="text-muted-foreground"
              title={user.is_active ? 'Deactivate user' : 'Activate user'}
              aria-label={user.is_active ? 'Deactivate user' : 'Activate user'}
            >
              {user.is_active ? <ToggleRight strokeWidth={1.5} /> : <ToggleLeft strokeWidth={1.5} />}
            </Button>
            <Link
              href={`/users/super-admin/${user.id}/edit`}
              title="Edit user"
              aria-label="Edit user"
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'text-muted-foreground')}
            >
              <Pencil strokeWidth={1.5} />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDeleteUser(user.id)}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              title="Delete user"
              aria-label="Delete user"
            >
              <Trash2 strokeWidth={1.5} />
            </Button>
          </div>
        );
      },
    },
  ];
}
