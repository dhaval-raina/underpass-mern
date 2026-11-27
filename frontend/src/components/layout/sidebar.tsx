'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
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
  type LucideIcon,
} from 'lucide-react';
import { useState, useCallback } from 'react';

interface NavChild {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string;
  icon: LucideIcon;
  children: NavChild[];
}

interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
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
  { href: '/map', label: 'Map', icon: MapPin },
  { href: '/underpasses', label: 'Underpasses', icon: TrafficCone },
  'divider',
  { href: '/history', label: 'History', icon: History },
  { href: '/error-history', label: 'Error history', icon: AlertCircle },
  'divider',
  { href: '/mac-binding', label: 'MAC binding', icon: Link2 },
  { href: '/ota-update', label: 'OTA update', icon: Upload },
  {
    label: 'Masters',
    icon: Layers,
    children: [
      { href: '/zones', label: 'Zones', icon: Grid3x3 },
      { href: '/wards', label: 'Wards', icon: LocateFixed },
    ],
  },
  'divider',
  { href: '/users', label: 'Users', icon: Users },
];

/** Shared row styles: 36px rows, 16px icons in one column, 10px gap to the label. */
const rowBase =
  'relative flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none transition-colors duration-150 ease-ui focus-visible:ring-2 focus-visible:ring-sidebar-ring/60';
const rowIdle = 'text-subtle-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground';
const rowActive = 'bg-sidebar-accent text-sidebar-foreground shadow-[inset_0_0_0_1px_var(--sidebar-border)]';
const iconCls = 'size-4 shrink-0';

/** Flat product mark: an underpass arch with the water line across it, in the accent color. */
function LogoMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-brand" fill="none" aria-hidden>
      <path d="M3 20V11a9 9 0 0 1 18 0v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 20v-8a5 5 0 0 1 10 0v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M2 16.5h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="2.5 2.5" />
    </svg>
  );
}

/** Thin accent bar marking the selected row. */
function ActiveBar() {
  return <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-sidebar-primary" aria-hidden />;
}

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
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        title={collapsed ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
        className={cn(rowBase, active ? rowActive : rowIdle, collapsed && 'md:justify-center md:px-0')}
      >
        {active && <ActiveBar />}
        <Icon className={iconCls} strokeWidth={1.5} />
        <span className={cn('truncate', collapsed && 'md:hidden')}>{item.label}</span>
      </Link>
    );
  }

  function renderNavGroup(item: NavGroup) {
    const Icon = item.icon;
    const open = openSections[item.label] ?? false;
    const groupActive = isChildActive(pathname, item.children);

    return (
      <div key={item.label} className="space-y-0.5">
        <button
          type="button"
          title={collapsed ? item.label : undefined}
          aria-expanded={open}
          className={cn(
            rowBase,
            'cursor-pointer',
            rowIdle,
            groupActive && 'text-sidebar-foreground',
            collapsed && 'md:justify-center md:px-0'
          )}
          onClick={() => toggleSection(item.label)}
        >
          <Icon className={iconCls} strokeWidth={1.5} />
          <span className={cn('flex-1 truncate text-left', collapsed && 'md:hidden')}>{item.label}</span>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-ui',
              open && 'rotate-180',
              collapsed && 'md:hidden'
            )}
            strokeWidth={1.5}
          />
        </button>
        {open && (
          <div className={cn('space-y-0.5', collapsed && 'md:hidden')}>
            {item.children.map((child) => {
              const ChildIcon = child.icon;
              const childActive = isActive(child.href, pathname);
              return (
                <Link
                  key={child.href}
                  href={child.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={childActive ? 'page' : undefined}
                  className={cn(rowBase, 'pl-9', childActive ? rowActive : rowIdle)}
                >
                  {childActive && <ActiveBar />}
                  <ChildIcon className={cn(iconCls, 'text-muted-foreground')} strokeWidth={1.5} />
                  <span className="truncate">{child.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
        className="fixed left-3 top-3 z-50 inline-flex size-8 items-center justify-center rounded-lg text-subtle-foreground transition-colors duration-150 ease-ui hover:bg-accent md:hidden"
      >
        <Menu className="size-4" strokeWidth={1.5} />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={cn(
          'flex h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar',
          collapsed ? 'md:w-16' : 'md:w-60',
          'max-md:fixed max-md:left-0 max-md:top-0 max-md:z-50 max-md:w-64 max-md:transition-transform max-md:duration-300 max-md:ease-ui',
          mobileOpen ? 'max-md:translate-x-0' : 'max-md:-translate-x-full'
        )}
      >
        <div
          className={cn(
            'flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4',
            collapsed && 'md:justify-center md:px-0'
          )}
        >
          <Link href="/" className={cn('flex items-center gap-2.5 overflow-hidden rounded-md', collapsed && 'md:hidden')}>
            <LogoMark />
            <span className="text-base font-medium leading-none text-sidebar-foreground">Underpass</span>
          </Link>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 ease-ui hover:bg-sidebar-accent hover:text-sidebar-foreground md:inline-flex"
          >
            <ChevronLeft
              className={cn('size-4 transition-transform duration-200 ease-ui', collapsed && 'rotate-180')}
              strokeWidth={1.5}
            />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent md:hidden"
          >
            <X className="size-4" strokeWidth={1.5} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {navItems.map((item, i) => {
            if (item === 'divider') {
              return <div key={'divider-' + i} className="mx-2.5 my-3 h-px bg-sidebar-border" />;
            }
            if (isNavGroup(item)) return renderNavGroup(item);
            if (isNavLink(item)) return renderNavLink(item);
            return null;
          })}
        </nav>

        <div className="shrink-0 space-y-0.5 border-t border-sidebar-border px-3 py-3">
          {renderNavLink({ href: '/profile', label: 'Profile', icon: User })}
          <button
            type="button"
            title={collapsed ? 'Log out' : undefined}
            className={cn(rowBase, rowIdle, 'cursor-pointer', collapsed && 'md:justify-center md:px-0')}
            onClick={logout}
          >
            <LogOut className={iconCls} strokeWidth={1.5} />
            <span className={cn(collapsed && 'md:hidden')}>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
