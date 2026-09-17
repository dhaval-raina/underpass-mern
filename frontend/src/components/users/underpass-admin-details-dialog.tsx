'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Dialog } from '@base-ui/react/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AdminUser } from '@/types';
import {
  Building2,
  Mail,
  Phone,
  Calendar,
  ExternalLink,
  Pencil,
  Search,
  X,
  Copy,
  Check,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';

interface UnderpassAdminDetailsDialogProps {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Deterministic gradient avatar generator */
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

  const avatarGradient = getAvatarColors(user.name, user.id);
  const initials = getInitials(user.name);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-2xl max-h-[88vh] bg-background border border-border/80 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 transition-all duration-200">
          {/* Header Banner */}
          <div className="relative px-6 pt-6 pb-5 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b border-border/60">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`size-14 rounded-2xl bg-gradient-to-br ${avatarGradient} flex items-center justify-center text-xl font-bold shadow-md ring-2 ring-background`}
                >
                  {initials}
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Dialog.Title className="text-xl font-bold tracking-tight text-foreground">
                      {user.name}
                    </Dialog.Title>
                    <Badge
                      variant={user.is_active ? 'default' : 'secondary'}
                      className="px-2.5 py-0.5 text-xs font-medium"
                    >
                      <span
                        className={`size-1.5 rounded-full mr-1.5 inline-block ${
                          user.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground'
                        }`}
                      />
                      {user.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <Dialog.Description className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                    <span>Underpass Administrator</span>
                    <span>•</span>
                    <span>ID #{user.id}</span>
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </Button>
                }
              />
            </div>

            {/* Quick Contact Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 pt-3 border-t border-border/40 text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-card/60 border border-border/50">
                <div className="flex items-center gap-2 truncate">
                  <Mail className="size-3.5 text-primary shrink-0" />
                  <span className="truncate text-foreground font-medium">{user.email}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => handleCopy(user.email, 'email')}
                  title="Copy email"
                >
                  {copiedEmail ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                </Button>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-card/60 border border-border/50">
                <div className="flex items-center gap-2 truncate">
                  <Phone className="size-3.5 text-primary shrink-0" />
                  <span className="truncate text-foreground font-medium">
                    {user.mobile_no || 'No mobile listed'}
                  </span>
                </div>
                {user.mobile_no && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleCopy(user.mobile_no!, 'phone')}
                    title="Copy phone"
                  >
                    {copiedPhone ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Underpasses Body */}
          <div className="p-6 overflow-y-auto flex-1 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-primary" />
                <h3 className="font-semibold text-sm text-foreground">
                  Assigned Underpasses
                </h3>
                <Badge variant="outline" className="text-xs px-2 py-0">
                  {underpasses.length} Total
                </Badge>
              </div>

              {underpasses.length > 5 && (
                <div className="relative w-full sm:w-56">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Filter underpasses..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-8 text-xs pl-8 pr-3"
                  />
                </div>
              )}
            </div>

            {underpasses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed rounded-xl p-6 bg-muted/20">
                <ShieldAlert className="size-10 text-muted-foreground/60 mb-2 stroke-1" />
                <p className="font-medium text-sm text-foreground">No Underpasses Assigned</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  This administrator currently does not have access to any specific underpasses.
                </p>
                <Link href={`/users/underpass-admin/${user.id}/edit`} className="mt-4">
                  <Button size="sm" variant="outline">
                    <Pencil className="size-3 mr-1.5" /> Assign Underpasses
                  </Button>
                </Link>
              </div>
            ) : filteredUnderpasses.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                No underpasses match &quot;{search}&quot;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                {filteredUnderpasses.map((u, index) => (
                  <div
                    key={u.id || index}
                    className="group flex items-center justify-between p-3 rounded-xl border border-border/70 bg-card hover:bg-muted/40 hover:border-primary/40 transition-all shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <span className="size-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate leading-tight">
                          {u.underpass_name}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          ID: #{u.id}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/underpasses/${u.id}`}
                      className="opacity-80 group-hover:opacity-100 transition-opacity"
                    >
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="rounded-lg text-primary hover:bg-primary/10"
                        title="View underpass details"
                      >
                        <ExternalLink className="size-3" />
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dialog Footer */}
          <div className="px-6 py-4 bg-muted/30 border-t border-border/60 flex items-center justify-between">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Calendar className="size-3" />
              <span>Created {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Link href={`/users/underpass-admin/${user.id}/edit`}>
                <Button size="sm" variant="outline" className="h-8">
                  <Pencil className="size-3 mr-1.5" /> Edit User
                </Button>
              </Link>
              <Dialog.Close
                render={
                  <Button size="sm" variant="default" className="h-8">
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
