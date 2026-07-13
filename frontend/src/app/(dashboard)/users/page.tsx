'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, UserCog } from 'lucide-react';

export default function UsersPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">User Management</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <Link href="/users/super-admin">
          <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Shield className="h-6 w-6 text-blue-600" />
                Super Admins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Manage super administrator accounts with full system access</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/users/underpass-admin">
          <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <UserCog className="h-6 w-6 text-green-600" />
                Underpass Admins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Manage underpass administrators with per-underpass access</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
