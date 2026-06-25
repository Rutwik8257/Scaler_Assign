'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) return null;

  const isActive = (path: string) => pathname.startsWith(path);

  return (
    <nav className="bg-[#232f3e] text-white">
      <div className="flex items-center justify-between px-4 h-12 border-b border-gray-700">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-semibold">Route 53</Link>
          <div className="flex gap-1 text-sm">
            <Link href="/hosted-zones" className={`px-3 py-2 rounded ${isActive('/hosted-zones') ? 'bg-[#37475a]' : 'hover:bg-[#37475a]'}`}>
              Hosted zones
            </Link>
            <Link href="/dashboard" className={`px-3 py-2 rounded ${isActive('/dashboard') ? 'bg-[#37475a]' : 'hover:bg-[#37475a]'}`}>
              Dashboard
            </Link>
            <Link href="/health-checks" className={`px-3 py-2 rounded ${isActive('/health-checks') ? 'bg-[#37475a]' : 'hover:bg-[#37475a]'}`}>
              Health checks
            </Link>
            <Link href="/traffic-policies" className={`px-3 py-2 rounded ${isActive('/traffic-policies') ? 'bg-[#37475a]' : 'hover:bg-[#37475a]'}`}>
              Traffic policies
            </Link>
            <Link href="/resolver" className={`px-3 py-2 rounded ${isActive('/resolver') ? 'bg-[#37475a]' : 'hover:bg-[#37475a]'}`}>
              Resolver
            </Link>
            <Link href="/profiles" className={`px-3 py-2 rounded ${isActive('/profiles') ? 'bg-[#37475a]' : 'hover:bg-[#37475a]'}`}>
              Profiles
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span>{user.username}</span>
          <button onClick={logout} className="hover:underline">Logout</button>
        </div>
      </div>
    </nav>
  );
}
