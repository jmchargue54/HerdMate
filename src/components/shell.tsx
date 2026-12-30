'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  PiggyBank,
  ChartNoAxesCombined,
  Settings,
  ArrowUpRight,
  Leaf,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useWorkspace } from './workspace-provider';
import { signOut } from '@/app/auth/actions';
export function Shell({ children }: { children: React.ReactNode }) {
  const { data, demo, switchRole } = useWorkspace();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) closeButton.current?.focus();
  }, [open]);
  function closeNavigation() {
    setOpen(false);
    menuButton.current?.focus();
  }
  const nav = [
    {
      href: '/dashboard',
      label: data.role === 'breeder' ? 'Overview' : 'My overview',
      icon: LayoutDashboard,
    },
    {
      href: '/herd',
      label: data.role === 'breeder' ? 'Herd management' : 'My animals',
      icon: PiggyBank,
    },
    { href: '/growth', label: 'Weight & growth', icon: ChartNoAxesCombined },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];
  return (
    <div className="app-shell">
      <aside
        id="workspace-navigation"
        className={`sidebar ${open ? 'sidebar-open' : ''}`}
        onKeyDown={(event) => {
          if (event.key === 'Escape') closeNavigation();
        }}
      >
        <Link className="brand" href="/dashboard">
          <span className="brand-mark">
            <Leaf size={23} />
          </span>
          <span>
            Breed & Show<span className="brand-pro">PRO</span>
          </span>
        </Link>
        <button
          className="mobile-close"
          ref={closeButton}
          onClick={closeNavigation}
          aria-label="Close navigation"
        >
          <X />
        </button>
        <div className="farm-select">
          <span className="farm-avatar">
            {(data.organization?.name || 'My animals').slice(0, 1)}
          </span>
          <div>
            <strong>{data.organization?.name || 'Exhibitor workspace'}</strong>
            <small>{data.role === 'breeder' ? 'Breeder workspace' : 'Exhibitor workspace'}</small>
          </div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {nav.map((n) => (
            <Link
              onClick={() => setOpen(false)}
              aria-current={path.startsWith(n.href) ? 'page' : undefined}
              className={`nav-item ${path.startsWith(n.href) ? 'active' : ''}`}
              key={n.href}
              href={n.href}
            >
              <n.icon size={19} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="eyebrow">A LITTLE MORE CLARITY.</span>
          <h3>A stronger season.</h3>
          <p>
            Good records today.
            <br />
            Better decisions tomorrow.
          </p>
          <Leaf size={28} />
        </div>
        <div className="sidebar-bottom">
          {demo ? (
            <button onClick={switchRole} className="switch-role">
              Try {data.role === 'breeder' ? 'exhibitor' : 'breeder'} view{' '}
              <ArrowUpRight size={16} />
            </button>
          ) : (
            <form action={signOut}>
              <button className="switch-role">
                Sign out <LogOut size={16} />
              </button>
            </form>
          )}
          <div className="user">
            <span className="user-avatar">{data.display_name.slice(0, 1) || 'B'}</span>
            <div>
              <strong>{data.display_name || 'Welcome'}</strong>
              <small>{demo ? 'Demo account' : data.role}</small>
            </div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>
      {open && (
        <button className="mobile-scrim" aria-label="Close navigation" onClick={closeNavigation} />
      )}
      <div className="main-column">
        <header className="topbar">
          <div className="flex items-center gap-3">
            <button
              className="mobile-menu"
              ref={menuButton}
              aria-expanded={open}
              aria-controls="workspace-navigation"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={22} />
            </button>
            <span>
              Workspace <span className="mx-3 text-stone-300">/</span>{' '}
              <strong>{nav.find((n) => path.startsWith(n.href))?.label || 'Animal profile'}</strong>
            </span>
          </div>
          <span className="topbar-status">
            <span className="online-dot" />
            {demo ? 'Interactive demo' : 'Connected workspace'}
          </span>
        </header>
        {demo && (
          <div className="demo-strip">
            You’re exploring a sample farm. Changes stay in this browser.{' '}
            <Link href="/settings">
              Set up your farm <ArrowUpRight size={13} />
            </Link>
          </div>
        )}
        <main id="main-content" className="main-content">
          {children}
        </main>
        <footer className="app-footer">
          <span>HerdMate</span>
          <span>Thoughtful records. Confident showing.</span>
        </footer>
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={path.startsWith(n.href) ? 'page' : undefined}
              className={path.startsWith(n.href) ? 'active' : ''}
            >
              <n.icon size={19} />
              <span>
                {n.href === '/dashboard'
                  ? 'Home'
                  : n.href === '/herd'
                    ? 'Animals'
                    : n.href === '/growth'
                      ? 'Growth'
                      : 'Settings'}
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
