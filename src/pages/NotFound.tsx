import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-background p-6"
      style={{ background: 'var(--gradient-hero)' }}
    >
      <Card className="gradient-card border-border/50 shadow-card max-w-md w-full">
        <CardContent className="p-8 text-center space-y-4">
          <p className="text-4xl font-bold font-heading text-gradient-gold">404</p>
          <h1 className="text-xl font-bold font-heading text-foreground">Page not found</h1>
          <p className="text-sm text-muted-foreground">
            The page <code className="text-foreground">{location.pathname}</code> does not exist.
          </p>
          <Button
            asChild
            className="gradient-gold text-primary-foreground font-semibold hover:opacity-90 shadow-gold"
          >
            <Link to="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotFound;
