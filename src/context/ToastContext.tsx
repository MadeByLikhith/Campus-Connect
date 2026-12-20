import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((type: ToastType, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts(prev => [...prev, { id, type, message }]);

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toastValue = React.useMemo<ToastContextType>(() => ({
    success: (msg: string) => addToast('success', msg),
    error: (msg: string) => addToast('error', msg),
    info: (msg: string) => addToast('info', msg),
  }), [addToast]);

  return (
    <ToastContext.Provider value={toastValue}>
      {children}
      {/* Toast Render Container */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-3 max-w-md w-full pointer-events-none px-4 sm:px-0">
        {toasts.map(toast => {
          let bg = 'bg-white';
          let border = 'border-black';
          let icon = <Info className="w-5 h-5 text-[#4F78FF]" />;
          let bar = 'bg-[#4F78FF]';

          if (toast.type === 'success') {
            icon = <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />;
            bar = 'bg-[#22C55E]';
          } else if (toast.type === 'error') {
            icon = <AlertCircle className="w-5 h-5 text-[#EF4444]" />;
            bar = 'bg-[#EF4444]';
          }

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 p-4 bg-white border-2 ${border} rounded-xl shadow-retro transition-all transform duration-200 animate-in fade-in slide-in-from-bottom-5`}
            >
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${bar}`} />
              <div className="flex-shrink-0 pt-0.5">{icon}</div>
              <div className="flex-1 text-sm font-semibold text-[#0A0A0A] leading-snug">
                {toast.message}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-gray-400 hover:text-black transition-colors p-0.5"
                aria-label="Dismiss toast"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
