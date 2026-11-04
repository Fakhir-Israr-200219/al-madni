import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import { fetchSettings, updateSettings } from "../../app/Slices/settingSlice";
import { showToast } from "../../app/Slices/toastSlice";
import { invoke } from "@tauri-apps/api/core";
import {
  FaLock, FaStickyNote, FaMoon, FaSun, FaDownload,
  FaSave, FaFileCsv, FaKey, FaCreditCard, FaEye, FaEyeSlash // ✅ Yeh add karein
} from "react-icons/fa";

const Settings = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { settings, loading } = useSelector((state: RootState) => state.setting);

  // Local State
  const [invoicePin, setInvoicePin] = useState("");
  const [paymentPin, setPaymentPin] = useState("");
  const [invoiceNote, setInvoiceNote] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  // ✅ PIN Visibility States
  const [showInvoicePin, setShowInvoicePin] = useState(false);
  const [showPaymentPin, setShowPaymentPin] = useState(false);
  // Fetch settings on mount
  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  // Update local state when settings are loaded
  useEffect(() => {
    if (settings) {
      setInvoicePin(settings["invoice_edit_pin"] || "");
      setPaymentPin(settings["payment_edit_pin"] || "");
      setInvoiceNote(settings["invoice_note"] || "");
      setDarkMode(settings["dark_mode"] === "true");
    }
  }, [settings]);

  // ✅ Save Settings
  const handleSave = async () => {
    try {
      await dispatch(updateSettings({
        settings: [
          { key: "invoice_edit_pin", value: invoicePin },
          { key: "payment_edit_pin", value: paymentPin },
          { key: "invoice_note", value: invoiceNote },
          { key: "dark_mode", value: darkMode ? "true" : "false" },
        ]
      })).unwrap();

      dispatch(showToast({ type: "success", message: "Settings saved successfully!" }));

      // Dark mode apply karo instantly
      if (darkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (error: any) {
      dispatch(showToast({ type: "error", message: error || "Failed to save settings" }));
    }
  };

  // ✅ Export Data to CSV
  const handleExport = async () => {
    try {
      const msg = await invoke<string>('export_data_csv_command');
      dispatch(showToast({ type: "success", message: msg }));
    } catch (error: any) {
      dispatch(showToast({ type: "error", message: error || "Export failed" }));
    }
  };

  // ✅ Theme Input Class (Dark Mode Support)
  const inputClass = "w-full px-3.5 py-2 text-xs text-text-main bg-input-bg border border-border-col rounded-lg outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all placeholder:text-text-muted";

  return (
    <div className="space-y-3 p-1 w-full mx-auto max-w-5xl">
      {/* HEADER */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-text-main tracking-tight leading-normal">
            System Settings
          </h1>
          <p className="text-xs text-text-muted">
            Manage security, invoice preferences, and export data.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer disabled:opacity-50"
        >
          <FaSave className="text-sm" /> {loading ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. SECURITY SETTINGS (PINs) */}
        <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden">
          <div className="px-4 py-3 border-b border-border-col bg-main-bg/50 flex items-center gap-2">
            <FaLock className="text-text-muted text-sm" />
            <h2 className="text-sm font-bold text-text-main">Security PINs</h2>
          </div>
          <div className="p-4 space-y-4">
            {/* Invoice PIN */}
            <div>
              <label className="block text-[11px] font-semibold text-text-muted mb-1">Invoice Edit PIN</label>
              <div className="relative">
                <FaKey className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
                <input
                  type={showInvoicePin ? "text" : "password"} // ✅ Type change
                  maxLength={4}
                  placeholder="e.g. 1234 (Leave blank for no PIN)"
                  value={invoicePin}
                  onChange={(e) => setInvoicePin(e.target.value.replace(/\D/g, ''))}
                  className={`${inputClass} pl-8 pr-9 font-mono tracking-widest`} // ✅ pr-9 for right icon
                />
                <button
                  type="button"
                  onClick={() => setShowInvoicePin(!showInvoicePin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main transition-all cursor-pointer"
                >
                  {showInvoicePin ? <FaEyeSlash className="text-xs" /> : <FaEye className="text-xs" />}
                </button>
              </div>
            </div>

            {/* Payment PIN */}
            <div>
              <label className="block text-[11px] font-semibold text-text-muted mb-1">Payment Edit PIN</label>
              <div className="relative">
                <FaCreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
                <input
                  type={showPaymentPin ? "text" : "password"} // ✅ Type change
                  maxLength={4}
                  placeholder="e.g. 1234 (Leave blank for no PIN)"
                  value={paymentPin}
                  onChange={(e) => setPaymentPin(e.target.value.replace(/\D/g, ''))}
                  className={`${inputClass} pl-8 pr-9 font-mono tracking-widest`} // ✅ pr-9 for right icon
                />
                <button
                  type="button"
                  onClick={() => setShowPaymentPin(!showPaymentPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main transition-all cursor-pointer"
                >
                  {showPaymentPin ? <FaEyeSlash className="text-xs" /> : <FaEye className="text-xs" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 2. INVOICE SETTINGS (Note & Theme) */}
        <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden">
          <div className="px-4 py-3 border-b border-border-col bg-main-bg/50 flex items-center gap-2">
            <FaStickyNote className="text-text-muted text-sm" />
            <h2 className="text-sm font-bold text-text-main">Invoice Preferences</h2>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-text-muted mb-1">Invoice Footer Note</label>
              <textarea
                rows={3}
                placeholder="e.g. Thank you for your business!"
                value={invoiceNote}
                onChange={(e) => setInvoiceNote(e.target.value)}
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border-col">
              <div className="flex items-center gap-2">
                {darkMode ? <FaMoon className="text-text-main text-sm" /> : <FaSun className="text-orange-500 text-sm" />}
                <span className="text-xs font-semibold text-text-main">Dark Mode</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={darkMode}
                  onChange={(e) => setDarkMode(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600 dark:peer-checked:bg-orange-500"></div>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* 3. EXPORT DATA SECTION */}
      <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden">
        <div className="px-4 py-3 border-b border-border-col bg-main-bg/50 flex items-center gap-2">
          <FaFileCsv className="text-text-muted text-sm" />
          <h2 className="text-sm font-bold text-text-main">Data Export</h2>
        </div>
        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-text-main mb-1 font-medium">Export All Data to CSV</p>
            <p className="text-[10px] text-text-muted">
              Download complete backup of Invoices, Payments, and Customers in a single CSV file.
            </p>
          </div>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
          >
            <FaDownload className="text-sm" /> Export Data
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;