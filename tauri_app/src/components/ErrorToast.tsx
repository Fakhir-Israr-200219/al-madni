import React from 'react';
import { FaExclamationCircle, FaTimes } from 'react-icons/fa';

interface ErrorToastProps {
  message: string;
  onClose: () => void;
}

export const ErrorToast: React.FC<ErrorToastProps> = ({ message, onClose }) => {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 bg-rose-600 text-white px-4 py-3 rounded-lg shadow-xl border border-rose-500 animate-slide-up min-w-[300px] max-w-md">
      {/* Icon */}
      <FaExclamationCircle className="text-xl text-rose-100 shrink-0" />

      {/* Message Content */}
      <div className="flex-1 text-sm font-medium leading-snug">
        {message}
      </div>

      {/* Manual Close Button */}
      <button
        onClick={onClose}
        className="text-rose-200 hover:text-white p-1 rounded-md transition-colors focus:outline-none"
        aria-label="Close"
      >
        <FaTimes className="text-base" />
      </button>
    </div>
  );
};