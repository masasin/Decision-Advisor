
import React, { useEffect } from 'react';
import { CheckIcon, AlertTriangleIcon } from './Icons';

export interface ToastMessage {
    id: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onUndo?: () => void;
}

interface Props {
    toasts: ToastMessage[];
    removeToast: (id: string) => void;
}

export const ToastContainer: React.FC<Props> = ({ toasts, removeToast }) => {
    return (
        <div className="fixed bottom-20 md:bottom-8 right-4 md:right-8 z-50 flex flex-col gap-3 pointer-events-none">
            {toasts.map(t => (
                <Toast key={t.id} toast={t} onDismiss={() => removeToast(t.id)} />
            ))}
        </div>
    );
};

const Toast: React.FC<{ toast: ToastMessage, onDismiss: () => void }> = ({ toast, onDismiss }) => {
    useEffect(() => {
        const timer = setTimeout(onDismiss, 5000);
        return () => clearTimeout(timer);
    }, [onDismiss]);

    return (
        <div className="pointer-events-auto flex items-center gap-3 bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-3 rounded shadow-lg animate-slide-in-right max-w-sm">
            {toast.type === 'success' && <CheckIcon className="w-5 h-5 text-emerald-400 dark:text-emerald-600" />}
            {toast.type === 'error' && <AlertTriangleIcon className="w-5 h-5 text-red-400 dark:text-red-600" />}
            <div className="flex-1 text-sm font-medium">{toast.message}</div>
            {toast.onUndo && (
                <button 
                    onClick={() => { toast.onUndo?.(); onDismiss(); }}
                    className="text-indigo-300 dark:text-indigo-600 hover:text-indigo-100 dark:hover:text-indigo-800 font-bold text-sm px-2"
                >
                    UNDO
                </button>
            )}
        </div>
    );
};
