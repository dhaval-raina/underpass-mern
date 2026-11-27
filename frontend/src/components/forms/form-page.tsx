'use client';

import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

/** Native <select> styled to match the Input primitive. */
export const selectClassName =
  'h-8 w-full cursor-pointer rounded-lg border border-input bg-transparent px-2.5 text-sm text-foreground outline-none transition-colors duration-150 ease-ui focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/** Back link (outline icon) and page title shown above a form card. */
export function FormPageHeader({
  backHref,
  backLabel,
  title,
}: {
  backHref: string;
  backLabel: string;
  title: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Link
        href={backHref}
        aria-label={backLabel}
        title={backLabel}
        className={buttonVariants({ variant: 'outline', size: 'icon' })}
      >
        <ArrowLeft strokeWidth={1.5} />
      </Link>
      <h1 className="text-2xl font-medium leading-tight text-foreground">{title}</h1>
    </div>
  );
}

/** Cancel (secondary) and submit (primary) buttons, right-aligned at the bottom of a form. */
export function FormActions({
  cancelHref,
  submitLabel,
  pending,
}: {
  cancelHref: string;
  submitLabel: string;
  pending: boolean;
}) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <Link href={cancelHref} className={buttonVariants({ variant: 'outline' })}>
        Cancel
      </Link>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" strokeWidth={1.5} />}
        {submitLabel}
      </Button>
    </div>
  );
}

/** Placeholder shown while an edit form's record loads. */
export function FormPageSkeleton() {
  return (
    <div className="max-w-3xl space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}
