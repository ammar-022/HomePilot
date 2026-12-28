import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

/** Shows short success / error messages in the top-right corner (instead of browser alerts). */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, type, message }]);
    setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (message) => show('success', message),
    error: (message) => show('error', message),
  }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="hp-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`hp-toast hp-toast-${t.type}`} role="status">
            <i className={`bi ${t.type === 'success' ? 'bi-check-circle' : 'bi-exclamation-circle'}`} />
            <span>{t.message}</span>
            <button type="button" className="hp-toast-close" aria-label="Dismiss message" onClick={() => dismiss(t.id)}>
              <i className="bi bi-x-lg" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
