import React, { useState } from "react";
import { FaLock, FaSpinner } from "react-icons/fa";

interface VerifyPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerify: (pin: string) => Promise<void>;
  isVerifying: boolean;
}

const VerifyPinModal: React.FC<VerifyPinModalProps> = ({ isOpen, onClose, onVerify, isVerifying }) => {
  const [pin, setPin] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length === 0) return; // ✅ Sirf khali hone par rukay
    await onVerify(pin);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={isVerifying ? undefined : onClose} />
      
      <div className="relative bg-card-bg rounded-xl shadow-xl border border-border-col w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-4 py-3 border-b border-border-col bg-main-bg/50 flex items-center gap-2">
          <FaLock className="text-orange-500 text-sm" />
          <h3 className="text-sm font-bold text-text-main">Security Verification</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-text-muted">
            Please enter the Payment Edit PIN to authorize this change.
          </p>
          
          <div>
            <input
              type="password"
              maxLength={4}
              autoFocus
              placeholder="••••"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              className="w-full px-4 py-3 text-center text-2xl font-mono tracking-[1em] text-text-main bg-input-bg border border-border-col rounded-lg outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all placeholder:tracking-normal placeholder:text-sm"
              disabled={isVerifying}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isVerifying}
              className="px-3 py-1.5 rounded-lg border border-border-col text-text-main hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pin.length === 0 || isVerifying} // ✅ Ab sirf khali hone par disable hoga
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
              {isVerifying ? <FaSpinner className="animate-spin" /> : <FaLock />}
              {isVerifying ? "Verifying..." : "Verify & Update"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VerifyPinModal;