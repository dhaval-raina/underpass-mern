'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, UserCog } from 'lucide-react';

export default function UsersPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-medium leading-tight text-foreground">Users</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/users/super-admin" className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Card className="h-full cursor-pointer transition-colors duration-150 ease-ui hover:bg-muted/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium text-foreground">
                <Shield className="size-4 text-muted-foreground" strokeWidth={1.5} />
                Super admins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-subtle-foreground">Accounts with full system access</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/users/underpass-admin" className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Card className="h-full cursor-pointer transition-colors duration-150 ease-ui hover:bg-muted/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium text-foreground">
                <UserCog className="size-4 text-muted-foreground" strokeWidth={1.5} />
                Underpass admins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-subtle-foreground">Accounts with access to assigned underpasses only</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
