import { ReactNode, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { NavLink } from '@/components/NavLink';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  ArrowLeftRight,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Plus,
  Repeat,
  Target,
  UserCircle,
  Wallet,
} from 'lucide-react';

interface AppShellProps {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  onQuickAdd?: () => void;
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight, end: false },
  { to: '/budgets', label: 'Budgets', icon: Target, end: false },
  { to: '/recurring', label: 'Recurring', icon: Repeat, end: false },
  { to: '/categories', label: 'Categories', icon: PieChart, end: false },
  { to: '/reports', label: 'Reports', icon: FileBarChart, end: false },
  { to: '/profile', label: 'Profile', icon: UserCircle, end: false },
];

const MOBILE_BOTTOM_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Activity', icon: ArrowLeftRight, end: false },
  { to: '/budgets', label: 'Budgets', icon: Target, end: false },
  { to: '/categories', label: 'Categories', icon: PieChart, end: false },
  { to: '/profile', label: 'Profile', icon: UserCircle, end: false },
];

const AppShell = ({ title, subtitle, actions, onQuickAdd, children }: AppShellProps) => {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = profile?.username || user?.email?.split('@')[0] || 'Account';
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Original Sticky Top Header Navigation */}
      <header className="border-b border-border/50 bg-card/60 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 lg:gap-6 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 bg-card border-border/50">
                <div className="h-16 px-4 flex items-center gap-2.5 border-b border-border/50">
                  <div className="w-8 h-8 rounded-lg gradient-gold flex items-center justify-center">
                    <Wallet className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <span className="text-lg font-bold font-heading text-gradient-gold">
                    ExpenseTracker
                  </span>
                </div>
                <nav aria-label="Mobile navigation" className="p-3 space-y-1">
                  {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                      activeClassName="bg-primary/10 text-primary font-medium"
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>

            <NavLink to="/" end className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg gradient-gold flex items-center justify-center shadow-gold">
                <Wallet className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold font-heading text-gradient-gold">
                ExpenseTracker
              </span>
            </NavLink>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className="px-2.5 lg:px-3 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
                  activeClassName="bg-primary/10 text-primary font-medium"
                >
                  <Icon className="w-4 h-4 inline mr-1.5 -mt-0.5" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onQuickAdd && (
              <Button
                size="sm"
                onClick={onQuickAdd}
                className="gradient-gold text-primary-foreground font-semibold hover:opacity-90 shadow-gold gap-1.5 h-8"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add</span>
              </Button>
            )}
            <div className="hidden sm:flex items-center gap-2">
              <Avatar className="w-7 h-7 border border-primary/30">
                <AvatarImage src={profile?.avatar_url ?? undefined} alt={displayName} />
                <AvatarFallback className="bg-primary/10 text-primary text-[11px] font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground hidden xl:inline max-w-[160px] truncate">
                {user?.email}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              className="text-muted-foreground hover:text-foreground"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-6 pb-24 md:pb-8 space-y-6">
        {(title || actions) && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {title && (
              <div>
                <h1 className="text-2xl font-bold font-heading text-foreground">{title}</h1>
                {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
              </div>
            )}
            {actions && <div className="flex items-center gap-3 flex-wrap">{actions}</div>}
          </div>
        )}
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/50 px-2 py-1.5 flex items-center justify-around"
      >
        {MOBILE_BOTTOM_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-muted-foreground transition-colors"
            activeClassName="text-primary"
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default AppShell;
