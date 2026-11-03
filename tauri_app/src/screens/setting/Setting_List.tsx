import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import { fetchSettings, updateSettings } from "../../app/Slices/settingSlice";
import { showToast } from "../../app/Slices/toastSlice";
import { invoke } from "@tauri-apps/api/core";
import {
  FaLock, FaStickyNote, FaMoon, FaSun, FaDownload,
  FaSave, FaFileCsv, FaKey, FaCreditCard
} from "react-icons/fa";

const Settings = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { settings, loading } = useSelector((state: RootState) => state.setting);

  // Local State
  const [invoicePin, setInvoicePin] = useState("");
  const [paymentPin, setPaymentPin] = useState("");
  const [invoiceNote, setInvoiceNote] = useState("");
  const [darkMode, setDarkMode] = useState(false);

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

  const inputClass = "w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all";

  return (
    <div className="space-y-3 p-1 w-full mx-auto max-w-5xl">
      {/* HEADER */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-normal">
            System Settings
          </h1>
          <p className="text-xs text-gray-400">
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
        <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
            <FaLock className="text-gray-500 text-sm" />
            <h2 className="text-sm font-bold text-gray-800">Security PINs</h2>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">Invoice Edit PIN</label>
              <div className="relative">
                <FaKey className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                <input
                  type="password"
                  maxLength={4}
                  placeholder="e.g. 1234 (Leave blank for no PIN)"
                  value={invoicePin}
                  onChange={(e) => setInvoicePin(e.target.value.replace(/\D/g, ''))}
                  className={`${inputClass} pl-8 font-mono tracking-widest`}
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">Payment Edit PIN</label>
              <div className="relative">
                <FaCreditCard className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                <input
                  type="password"
                  maxLength={4}
                  placeholder="e.g. 1234 (Leave blank for no PIN)"
                  value={paymentPin}
                  onChange={(e) => setPaymentPin(e.target.value.replace(/\D/g, ''))}
                  className={`${inputClass} pl-8 font-mono tracking-widest`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. INVOICE SETTINGS (Note & Theme) */}
        <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
            <FaStickyNote className="text-gray-500 text-sm" />
            <h2 className="text-sm font-bold text-gray-800">Invoice Preferences</h2>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">Invoice Footer Note</label>
              <textarea
                rows={3}
                placeholder="e.g. Thank you for your business!"
                value={invoiceNote}
                onChange={(e) => setInvoiceNote(e.target.value)}
                className={`${inputClass} resize-none`}
              />
            </div>
            
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <div className="flex items-center gap-2">
                {darkMode ? <FaMoon className="text-gray-700 text-sm" /> : <FaSun className="text-orange-500 text-sm" />}
                <span className="text-xs font-semibold text-gray-700">Dark Mode</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={darkMode}
                  onChange={(e) => setDarkMode(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-gray-800"></div>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* 3. EXPORT DATA SECTION */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
          <FaFileCsv className="text-gray-500 text-sm" />
          <h2 className="text-sm font-bold text-gray-800">Data Export</h2>
        </div>
        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-600 mb-1 font-medium">Export All Data to CSV</p>
            <p className="text-[10px] text-gray-400">
              Download complete backup of Invoices, Payments, and Customers in a single CSV file.
            </p>
          </div>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
          >
            <FaDownload className="text-sm" /> Export Data
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;