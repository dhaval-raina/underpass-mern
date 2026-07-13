'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard,
  TrafficCone,
  History,
  Users,
  LogOut,
  ChevronLeft,
  Menu,
  X,
  MapPin,
  Layers,
  ChevronDown,
  AlertCircle,
  Link2,
  Upload,
  User,
} from 'lucide-react';
import { useState, useCallback } from 'react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/underpasses', label: 'Underpasses', icon: TrafficCone },
  { href: '/history', label: 'History', icon: History },
  { href: '/error-history', label: 'Error History', icon: AlertCircle },
  { href: '/mac-binding', label: 'MAC Binding', icon: Link2 },
  { href: '/ota-update', label: 'OTA Update', icon: Upload },
  {
    label: 'Masters',
    icon: Layers,
    children: [
      { href: '/zones', label: 'Zone', icon: MapPin },
      { href: '/wards', label: 'Ward', icon: MapPin },
    ],
  },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/profile', label: 'Profile', icon: User },
];

interface NavChild { href: string; label: string; icon: any; }
interface NavGroup { label: string; icon: any; children: NavChild[]; }
interface NavLink { href: string; label: string; icon: any; }
type NavItem = NavLink | NavGroup;

function isNavGroup(item: NavItem): item is NavGroup {
  return 'children' in item && Array.isArray((item as NavGroup).children);
}

function isChildActive(pathname: string, children: NavChild[]): boolean {
  return children.some((c) => pathname === c.href || pathname.startsWith(c.href + '/'));
}

export function Sidebar() {
  const pathname = usePathname();
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('sidebar-collapsed') === 'true';
    return false;
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    navItems.forEach((item) => {
      if (isNavGroup(item)) initial[item.label] = isChildActive(pathname, item.children);
    });
    return initial;
  });

  const toggleSection = useCallback((label: string) => {
    setOpenSections((prev) => ({ ...prev, [label]: !prev[label] }));
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('sidebar-collapsed', String(next));
  };

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between p-4 border-b border-border">
        {!collapsed && (
          <h1 className="font-bold text-lg text-foreground">Underpass</h1>
        )}
        <Button variant="ghost" size="icon" onClick={toggleCollapsed} className="h-8 w-8 hidden md:inline-flex">
          <ChevronLeft className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')} />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="h-8 w-8 md:hidden">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => {
          if (isNavGroup(item)) {
            const Icon = item.icon;
            const open = openSections[item.label] ?? false;
            return (
              <div key={item.label}>
                <Button
                  variant="ghost"
                  className={cn('w-full justify-start gap-3', collapsed && 'justify-center px-2')}
                  onClick={() => { if (!collapsed) toggleSection(item.label); }}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left">{item.label}</span>
                      <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
                    </>
                  )}
                </Button>
                {(!collapsed && open) && (
                  <div className="ml-2 mt-1 space-y-1">
                    {item.children.map((child) => {
                      const ChildIcon = child.icon;
                      const active = pathname === child.href || pathname.startsWith(child.href + '/');
                      return (
                        <Link key={child.href} href={child.href} onClick={() => setMobileOpen(false)}>
                          <Button
                            variant={active ? 'secondary' : 'ghost'}
                            className="w-full justify-start gap-3 pl-8"
                          >
                            <ChildIcon className="h-4 w-4 shrink-0" />
                            <span>{child.label}</span>
                          </Button>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
              <Button
                variant={active ? 'secondary' : 'ghost'}
                className={cn('w-full justify-start gap-3', collapsed && 'justify-center px-2')}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Button>
            </Link>
          );
        })}
      </nav>
      <div className="p-2 border-t border-border">
        <Button
          variant="ghost"
          className={cn('w-full justify-start gap-3', collapsed && 'justify-center px-2')}
          onClick={logout}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Logout</span>}
        </Button>
      </div>
    </>
  );

  return (
    <>
      <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} className="fixed top-3 left-3 z-50 md:hidden">
        <Menu className="h-5 w-5" />
      </Button>

      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={cn(
          'bg-sidebar border-r border-border h-screen flex flex-col transition-all duration-300 shrink-0',
          collapsed ? 'w-16' : 'w-60',
          'max-md:fixed max-md:left-0 max-md:top-0 max-md:z-50 max-md:shadow-xl',
          mobileOpen ? 'max-md:translate-x-0' : 'max-md:-translate-x-full'
        )}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
