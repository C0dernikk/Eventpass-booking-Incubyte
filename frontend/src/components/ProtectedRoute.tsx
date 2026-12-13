import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TicketLoader } from './TicketLoader';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [isValidating, setIsValidating] = useState(isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsValidating(false);
      return;
    }
    const timer = window.setTimeout(() => setIsValidating(false), 180);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isValidating) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <TicketLoader size="lg" label="Validating pass..." />
      </div>
    );
  }

  return <div className="animate-fade-slide-up">{children}</div>;
}
