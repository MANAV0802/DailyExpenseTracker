import { NavLink } from 'react-router-dom';
import { cn } from '@/utils/cn';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Overview' },
  { to: '/admin/members', label: 'Members' },
  { to: '/admin/expenses', label: 'Expenses' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/settlements', label: 'Settlements' },
  { to: '/admin/disputes', label: 'Disputes' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/budgets', label: 'Budgets' },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/month-end', label: 'Month-End' },
  { to: '/admin/notifications', label: 'Notifications' },
  { to: '/admin/audit-logs', label: 'Audit Logs' },
  { to: '/admin/settings', label: 'Settings' },
];

export function AdminNav() {
  return (
    <nav aria-label="Admin portal sections" className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
      {ADMIN_LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          className={({ isActive }) =>
            cn(
              'shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              isActive
                ? 'bg-primary text-primary-foreground shadow-elev-1'
                : 'border border-border bg-surface text-text-muted hover:text-text',
            )
          }
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
