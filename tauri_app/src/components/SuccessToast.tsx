import React, { useEffect } from 'react';
import { FaCheckCircle, FaTimes } from 'react-icons/fa';

interface SuccessToastProps {
  message: string;
  onClose: () => void;
}

export const SuccessToast: React.FC<SuccessToastProps> = ({ message, onClose }) => {
  // Auto-remove after 7.5 seconds (7500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 7500);

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3.5 bg-emerald-600 text-white px-5 py-4.5 rounded-xl shadow-2xl border border-emerald-500 animate-slide-up min-w-[320px] max-w-md min-h-[64px]">
      {/* Icon */}
      <FaCheckCircle className="text-2xl text-emerald-100 shrink-0" />

      {/* Message Content */}
      <div className="flex-1 text-sm font-medium leading-relaxed">
        {message}
      </div>

      {/* Manual Close Button */}
      <button
        onClick={onClose}
        className="text-emerald-200 hover:text-white p-1.5 rounded-lg hover:bg-emerald-700/50 transition-colors focus:outline-none cursor-pointer"
        aria-label="Close"
      >
        <FaTimes className="text-base" />
      </button>
    </div>
  );
};