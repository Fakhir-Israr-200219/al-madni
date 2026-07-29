import React, { useEffect } from 'react';
import { FaExclamationCircle, FaTimes } from 'react-icons/fa';

interface ErrorToastProps {
  message: string;
  onClose: () => void;
}

export const ErrorToast: React.FC<ErrorToastProps> = ({ message, onClose }) => {
  // Auto-remove after 7.5 seconds (7500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 7500);

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3.5 bg-rose-600 text-white px-5 py-4.5 rounded-xl shadow-2xl border border-rose-500 animate-slide-up min-w-[320px] max-w-md min-h-[64px]">
      {/* Icon */}
      <FaExclamationCircle className="text-2xl text-rose-100 shrink-0" />

      {/* Message Content */}
      <div className="flex-1 text-sm font-medium leading-relaxed">
        {message}
      </div>

      {/* Manual Close Button */}
      <button
        onClick={onClose}
        className="text-rose-200 hover:text-white p-1.5 rounded-lg hover:bg-rose-700/50 transition-colors focus:outline-none cursor-pointer"
        aria-label="Close"
      >
        <FaTimes className="text-base" />
      </button>
    </div>
  );
};