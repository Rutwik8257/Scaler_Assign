'use client';
import { useEffect, useState, ReactNode } from 'react';

interface ToastType {
  id: number;
  message: string;
  type: 'success' | 'error';
}

let addToast: ((msg: string, type: 'success' | 'error') => void) | null = null;

export function toast(message: string, type: 'success' | 'error' = 'success') {
  addToast?.(message, type);
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastType[]>([]);

  useEffect(() => {
    addToast = (message, type) => {
      const id = Date.now();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
    };
    return () => { addToast = null; };
  }, []);

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded shadow-lg text-white text-sm max-w-xs ${t.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
