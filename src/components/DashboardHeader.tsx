import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Wallet, LogOut, LayoutDashboard, PieChart, UserCircle } from 'lucide-react';
import { NavLink } from '@/components/NavLink';

const DashboardHeader = () => {
  const { user, signOut } = useAuth();

  return (
    <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-gold flex items-center justify-center">
              <Wallet className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold font-heading text-gradient-gold">ExpenseTracker</span>
          </div>
          <nav className="hidden sm:flex items-center gap-1">
            <NavLink
              to="/"
              className="px-3 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground transition-colors"
              activeClassName="bg-primary/10 text-primary"
              end
            >
              <LayoutDashboard className="w-4 h-4 inline mr-1.5" />
              Dashboard
            </NavLink>
            <NavLink
              to="/categories"
              className="px-3 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground transition-colors"
              activeClassName="bg-primary/10 text-primary"
            >
              <PieChart className="w-4 h-4 inline mr-1.5" />
              Categories
            </NavLink>
            <NavLink
              to="/profile"
              className="px-3 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground transition-colors"
              activeClassName="bg-primary/10 text-primary"
            >
              <UserCircle className="w-4 h-4 inline mr-1.5" />
              Profile
            </NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground hidden sm:block">{user?.email}</span>
          <Button variant="ghost" size="sm" onClick={signOut} className="text-muted-foreground hover:text-foreground">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
