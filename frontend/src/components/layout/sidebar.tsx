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
  Grid3x3,
  LocateFixed,
} from 'lucide-react';
import { useState, useCallback } from 'react';

interface NavChild {
  href: string;
  label: string;
  icon: any;
}

interface NavGroup {
  label: string;
  icon: any;
  children: NavChild[];
}

interface NavLink {
  href: string;
  label: string;
  icon: any;
}

type NavItem = NavLink | NavGroup | 'divider';

/** Type guard that checks whether a nav item is a NavGroup (has children). */
function isNavGroup(item: NavItem): item is NavGroup {
  return typeof item === 'object' && 'children' in item && Array.isArray((item as NavGroup).children);
}

/** Type guard that checks whether a nav item is a NavLink (has an href). */
function isNavLink(item: NavItem): item is NavLink {
  return typeof item === 'object' && 'href' in item;
}

/** Returns true if any child route matches or is nested under the given pathname. */
function isChildActive(pathname: string, children: NavChild[]): boolean {
  return children.some((c) => pathname === c.href || pathname.startsWith(c.href + '/'));
}

/** Returns true if the given href matches the current pathname or is a parent route. */
function isActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

const navItems: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/map', label: 'Map View', icon: MapPin },
  { href: '/underpasses', label: 'Underpasses', icon: TrafficCone },
  'divider',
  { href: '/history', label: 'History', icon: History },
  { href: '/error-history', label: 'Error History', icon: AlertCircle },
  'divider',
  { href: '/mac-binding', label: 'MAC Binding', icon: Link2 },
  { href: '/ota-update', label: 'OTA Update', icon: Upload },
  {
    label: 'Masters',
    icon: Layers,
    children: [
      { href: '/zones', label: 'Zone', icon: Grid3x3 },
      { href: '/wards', label: 'Ward', icon: LocateFixed },
    ],
  },
  'divider',
  { href: '/users', label: 'Users', icon: Users },
];

/**
 * Collapsible sidebar navigation with desktop collapsible mode and mobile drawer overlay.
 * - Desktop: toggles between expanded (w-60) and collapsed (w-16) via a chevron button
 * - Mobile: renders as a fixed drawer toggled by a hamburger menu button
 * - Collapsed state is persisted in localStorage under "sidebar-collapsed"
 * - Nav groups (e.g. "Masters") expand/collapse inline when not collapsed
 */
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

  function renderNavLink(item: NavLink) {
    const Icon = item.icon;
    const active = isActive(item.href, pathname);

    return (
      <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
        <Button
          variant="ghost"
          title={collapsed ? item.label : undefined}
          className={cn(
            'relative w-full justify-start gap-3 overflow-hidden',
            collapsed && 'justify-center px-2',
            active
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/60'
          )}
        >
          {active && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-r-full bg-sidebar-primary" />
          )}
          <Icon className={cn('h-4 w-4 shrink-0', active && 'text-sidebar-primary')} />
          {!collapsed && <span>{item.label}</span>}
        </Button>
      </Link>
    );
  }

  function renderNavGroup(item: NavGroup) {
    const Icon = item.icon;
    const open = openSections[item.label] ?? false;
    const groupActive = isChildActive(pathname, item.children);

    return (
      <div key={item.label}>
        <Button
          variant="ghost"
          title={collapsed ? item.label : undefined}
          className={cn(
            'relative w-full justify-start gap-3 overflow-hidden',
            collapsed && 'justify-center px-2',
            groupActive
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/60'
          )}
          onClick={() => { if (!collapsed) toggleSection(item.label); }}
        >
          {groupActive && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-r-full bg-sidebar-primary" />
          )}
          <Icon className={cn('h-4 w-4 shrink-0', groupActive && 'text-sidebar-primary')} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-200', open && 'rotate-180')} />
            </>
          )}
        </Button>
        {(!collapsed && open) && (
          <div className="ml-3 mt-1 space-y-0.5 border-l border-sidebar-border pl-2">
            {item.children.map((child) => {
              const ChildIcon = child.icon;
              const childActive = isActive(child.href, pathname);
              return (
                <Link key={child.href} href={child.href} onClick={() => setMobileOpen(false)}>
                  <Button
                    variant="ghost"
                    className={cn(
                      'relative w-full justify-start gap-3 overflow-hidden',
                      childActive
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/60'
                    )}
                  >
                    {childActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-0.5 rounded-r-full bg-sidebar-primary" />
                    )}
                    <ChildIcon className={cn('h-3.5 w-3.5 shrink-0', childActive && 'text-sidebar-primary')} />
                    <span className="text-sm">{child.label}</span>
                  </Button>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between px-4 h-14 border-b border-sidebar-border shrink-0 bg-sidebar/50">
        <div className={cn('flex items-center gap-3 overflow-hidden', collapsed && 'justify-center w-full')}>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 text-white text-xs font-black shadow-sm shrink-0">
            U
          </div>
          {!collapsed && (
            <span className="font-bold tracking-wider text-sm bg-gradient-to-r from-foreground via-foreground/90 to-foreground/70 bg-clip-text text-transparent">
              UNDERPASS
            </span>
          )}
        </div>
        <Button variant="ghost" size="icon" onClick={toggleCollapsed} className="h-7 w-7 hidden md:inline-flex shrink-0 text-sidebar-foreground/50 hover:text-sidebar-foreground">
          <ChevronLeft className={cn('h-3.5 w-3.5 transition-transform duration-200', collapsed && 'rotate-180')} />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} className="h-7 w-7 md:hidden shrink-0">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5 scrollbar-thin">
        {navItems.map((item, i) => {
          if (item === 'divider') {
            return <div key={'divider-' + i} className="my-2 mx-3 h-px bg-sidebar-border/60" />;
          }
          if (isNavGroup(item)) return renderNavGroup(item);
          if (isNavLink(item)) return renderNavLink(item);
          return null;
        })}
      </nav>

      <div className="p-2 border-t border-sidebar-border shrink-0 space-y-0.5">
        {renderNavLink({ href: '/profile', label: 'Profile', icon: User })}
        <Button
          variant="ghost"
          title={collapsed ? 'Logout' : undefined}
          className={cn(
            'w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/60',
            collapsed && 'justify-center px-2'
          )}
          onClick={logout}
        >
          <LogOut className="h-4 w-4 shrink-0" />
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
          'bg-sidebar border-r border-sidebar-border h-screen flex flex-col transition-all duration-300 shrink-0',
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
