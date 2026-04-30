'use client';

// components/shared/NavBar.tsx
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';

export function NavBar() {
  const pathname = usePathname();

  const links = [
    { href: '/dashboard', label: 'My Time Off', icon: '🏖️' },
    { href: '/approvals', label: 'Approvals', icon: '✅' },
  ];

  return (
    <nav className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm shadow-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 py-3">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white text-sm font-black group-hover:bg-blue-700 transition-colors">
            HR
          </div>
          <span className="text-lg font-black tracking-tight text-slate-900">
            Example<span className="text-blue-600">HR</span>
          </span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {links.map(({ href, label, icon }) => {
            const isActive = pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  'flex items-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <span className="hidden sm:inline">{icon}</span>
                <span>{label}</span>
                {isActive && (
                  <span className="ml-1 hidden h-1.5 w-1.5 rounded-full bg-blue-600 sm:inline-block" />
                )}
              </Link>
            );
          })}
        </div>

        {/* User badge */}
        <div className="hidden sm:flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-600 text-xs font-bold">
            AJ
          </div>
          <div className="text-right leading-none">
            <p className="text-xs font-semibold text-slate-800">Alice Johnson</p>
            <p className="text-[10px] text-slate-400">Employee · ID emp-1</p>
          </div>
        </div>
      </div>
    </nav>
  );
}
