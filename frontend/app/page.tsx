'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.push('/hosted-zones');
      } else {
        router.push('/login');
      }
    }
  }, [user, loading, router]);

  return <div className="flex items-center justify-center h-screen">Loading...</div>;
}
