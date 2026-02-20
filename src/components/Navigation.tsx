'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, CalendarDays, LayoutDashboard, Lightbulb } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Today', icon: LayoutDashboard },
  { href: '/daily', label: 'Daily', icon: Calendar },
  { href: '/weekly', label: 'Weekly', icon: CalendarDays },
  { href: '/strategic', label: 'Strategic', icon: Lightbulb },
];

export function Navigation() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm rounded-full px-2 py-2 shadow-lg flex gap-1 border border-stone-200 z-50">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${
              isActive
                ? 'bg-stone-800 text-white'
                : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Icon size={18} />
            <span className="text-sm font-medium">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
