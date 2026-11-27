'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Dialog } from '@base-ui/react/dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AdminUser } from '@/types';
import { ExternalLink, Pencil, Search, X, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface UnderpassAdminDetailsDialogProps {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Deterministic gradient avatar generator.
 * No longer used by the user tables or this dialog (they use a neutral tile).
 * Kept because ward/zone columns and the helper test still import it.
 */
export function getAvatarColors(name: string, id: number) {
  const gradients = [
    'from-blue-500 to-indigo-600 text-white',
    'from-emerald-500 to-teal-700 text-white',
    'from-violet-500 to-purple-700 text-white',
    'from-amber-500 to-orange-600 text-white',
    'from-rose-500 to-pink-600 text-white',
    'from-cyan-500 to-blue-600 text-white',
  ];
  const index = (id + (name?.length || 0)) % gradients.length;
  return gradients[index];
}

/** Formats user initials */
export function getInitials(name: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UnderpassAdminDetailsDialog({
  user,
  open,
  onOpenChange,
}: UnderpassAdminDetailsDialogProps) {
  const [search, setSearch] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const underpasses = user?.underpasses || [];

  const filteredUnderpasses = useMemo(() => {
    if (!search.trim()) return underpasses;
    const q = search.toLowerCase();
    return underpasses.filter((u) => u.underpass_name.toLowerCase().includes(q));
  }, [underpasses, search]);

  if (!user) return null;

  const handleCopy = (text: string, type: 'email' | 'phone') => {
    navigator.clipboard.writeText(text);
    if (type === 'email') {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
      toast.success('Email copied to clipboard');
    } else {
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
      toast.success('Phone number copied to clipboard');
    }
  };

  const initials = getInitials(user.name);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-150 ease-ui data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100vh-4rem)] w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground transition-[opacity,scale] duration-150 ease-ui data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
          {/* Header */}
          <div className="border-b border-border p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 select-none items-center justify-center rounded-lg bg-muted text-sm font-medium text-subtle-foreground">
                  {initials}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Dialog.Title className="text-base font-medium leading-snug text-foreground">
                      {user.name}
                    </Dialog.Title>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs',
                        user.is_active ? 'text-foreground' : 'text-muted-foreground'
                      )}
                    >
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          user.is_active ? 'bg-positive' : 'bg-muted-foreground/60'
                        )}
                      />
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <Dialog.Description className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>Underpass admin</span>
                    <span aria-hidden className="text-border">/</span>
                    <span className="font-mono">ID {user.id}</span>
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground"
                    aria-label="Close"
                  >
                    <X className="size-4" strokeWidth={1.5} />
                  </Button>
                }
              />
            </div>

            {/* Contact */}
            <div className="mt-4 grid grid-cols-1 gap-2 border-t border-border pt-4 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <span className="truncate font-mono text-xs text-foreground">{user.email}</span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="text-muted-foreground"
                  onClick={() => handleCopy(user.email, 'email')}
                  title="Copy email"
                  aria-label="Copy email"
                >
                  {copiedEmail ? (
                    <Check className="size-4 text-positive" strokeWidth={1.5} />
                  ) : (
                    <Copy className="size-4" strokeWidth={1.5} />
                  )}
                </Button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                {user.mobile_no ? (
                  <span className="truncate font-mono text-xs text-foreground">{user.mobile_no}</span>
                ) : (
                  <span className="truncate text-xs text-muted-foreground">No mobile listed</span>
                )}
                {user.mobile_no && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground"
                    onClick={() => handleCopy(user.mobile_no!, 'phone')}
                    title="Copy phone"
                    aria-label="Copy phone"
                  >
                    {copiedPhone ? (
                      <Check className="size-4 text-positive" strokeWidth={1.5} />
                    ) : (
                      <Copy className="size-4" strokeWidth={1.5} />
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Assigned underpasses */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-medium text-foreground">Assigned underpasses</h3>
                <Badge variant="secondary" className="font-mono">
                  {underpasses.length} total
                </Badge>
              </div>

              {underpasses.length > 5 && (
                <div className="relative w-full sm:w-56">
                  <Search
                    className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.5}
                  />
                  <Input
                    placeholder="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-8 pl-8 pr-3 text-sm"
                  />
                </div>
              )}
            </div>

            {underpasses.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-5 py-10 text-center">
                <p className="text-sm font-medium text-foreground">No underpasses assigned</p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  This admin doesn&apos;t have access to any underpasses
                </p>
                <Link
                  href={`/users/underpass-admin/${user.id}/edit`}
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-4')}
                >
                  <Pencil strokeWidth={1.5} /> Assign underpasses
                </Link>
              </div>
            ) : filteredUnderpasses.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No underpasses match &quot;{search}&quot;
              </div>
            ) : (
              <div className="grid max-h-80 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredUnderpasses.map((u, index) => (
                  <div
                    key={u.id || index}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 transition-colors duration-150 ease-ui hover:bg-muted/50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-xs text-muted-foreground">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm leading-tight text-foreground">
                          {u.underpass_name}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          ID {u.id}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/underpasses/${u.id}`}
                      title="View underpass details"
                      aria-label="View underpass details"
                      className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'text-muted-foreground')}
                    >
                      <ExternalLink className="size-4" strokeWidth={1.5} />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border bg-muted/50 px-5 py-4">
            <span className="font-mono text-xs text-muted-foreground">
              Created {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
            </span>
            <div className="flex items-center gap-2">
              <Link
                href={`/users/underpass-admin/${user.id}/edit`}
                className={buttonVariants({ variant: 'outline' })}
              >
                <Pencil strokeWidth={1.5} /> Edit user
              </Link>
              <Dialog.Close
                render={
                  <Button variant="default">
                    Done
                  </Button>
                }
              />
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
