import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  registerCompany,
  updateCompany,
  deleteCompany,
  fetchCompanies,
} from "../../app/Slices/companySlice";
import { showToast } from "../../app/Slices/toastSlice";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaTrash,
  FaBuilding,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaCity,
  FaImage,
  FaToggleOn,
} from "react-icons/fa";
import { open } from '@tauri-apps/plugin-dialog';
import { readFile } from '@tauri-apps/plugin-fs';
import { invoke } from '@tauri-apps/api/core';
import { convertFileSrc } from '@tauri-apps/api/core';

const Company_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { companies } = useSelector((state: RootState) => state.company);

  // Form States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Error states
  const [emailErr, setEmailErr] = useState(false);
  const [emailErrMsg, setEmailErrMsg] = useState("");
  const [phoneErr, setPhoneErr] = useState(false);
  const [phoneErrMsg, setPhoneErrMsg] = useState("");

  // Logo states
  const [selectedLogoPath, setSelectedLogoPath] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFileName, setLogoFileName] = useState<string>("");
  const [uploadedLogoPath, setUploadedLogoPath] = useState<string>("");

  // Delete Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // ============================================================
  // Fetch existing company data for edit mode
  // ============================================================
  useEffect(() => {
    if (isEdit && id) {
      const existing = companies.find((c) => c.id === Number(id));
      if (existing) {
        setName(existing.name);
        setEmail(existing.email || "");
        setPhone(existing.phone || "");
        setAddress(existing.address || "");
        setCity(existing.city || "");
        setIsActive(existing.is_active);
        if (existing.logo_url) {
          setUploadedLogoPath(existing.logo_url);
        }
      } else {
        dispatch(fetchCompanies());
      }
    }
  }, [id, isEdit, companies, dispatch]);

  // ============================================================
  // Validation Functions
  // ============================================================
  const validateEmail = (email: string): boolean => {
    if (!email.trim()) return true;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string): boolean => {
    if (!phone.trim()) return true;
    const phoneRegex = /^[+\d\s\-().]{7,20}$/;
    return phoneRegex.test(phone.trim());
  };

  // ============================================================
  // Blur Handlers
  // ============================================================
  const handleEmailBlur = () => {
    if (email.trim() && !validateEmail(email)) {
      setEmailErr(true);
      setEmailErrMsg("Please enter a valid email address.");
    } else {
      setEmailErr(false);
      setEmailErrMsg("");
    }
  };

  const handlePhoneBlur = () => {
    if (phone.trim() && !validatePhone(phone)) {
      setPhoneErr(true);
      setPhoneErrMsg("Please enter a valid phone number (e.g., +92-300-1234567).");
    } else {
      setPhoneErr(false);
      setPhoneErrMsg("");
    }
  };

  const nameErr = touched && !name.trim();

  // ✅ Theme Input Class
  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-sm text-text-main bg-input-bg rounded-lg border transition-all duration-200 outline-none placeholder:text-text-muted ${err
      ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
      : "border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  // ============================================================
  // Logo Upload Functions
  // ============================================================
  const handleLogoPick = async () => {
    try {
      const selected = await open({
        multiple: false,
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'] }],
      });
      if (selected) {
        const path = selected as string;
        setSelectedLogoPath(path);
        const parts = path.split(/[\\/]/);
        const fileName = parts[parts.length - 1];
        setLogoFileName(fileName);

        // Read file for preview
        const data = await readFile(path);
        const blob = new Blob([data]);
        const reader = new FileReader();
        reader.onload = (e) => setLogoPreview(e.target?.result as string);
        reader.readAsDataURL(blob);
      }
    } catch (err) {
      console.error("Error picking logo:", err);
      dispatch(showToast({ type: "error", message: "Failed to pick logo image." }));
    }
  };

  const uploadLogo = async (sourcePath: string, fileName: string): Promise<string> => {
    try {
      const savedPath = await invoke<string>("copy_company_logo_command", {
        sourcePath: sourcePath,
        fileName: fileName,
      });
      return savedPath;
    } catch (err) {
      console.error("Logo upload failed:", err);
      throw err;
    }
  };

  // ============================================================
  // Save / Update
  // ============================================================
  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    // Validate email
    if (email.trim() && !validateEmail(email)) {
      setEmailErr(true);
      setEmailErrMsg("Please enter a valid email address.");
      return;
    }

    // Validate phone
    if (phone.trim() && !validatePhone(phone)) {
      setPhoneErr(true);
      setPhoneErrMsg("Please enter a valid phone number.");
      return;
    }

    if (!name.trim() || isSubmitting) return;

    setIsSubmitting(true);

    try {
      let logoPath = uploadedLogoPath;

      // ✅ Fix: Logo ko sirf ek dafa upload karein (pehle 2 dafa ho raha tha)
      if (selectedLogoPath) {
        logoPath = await uploadLogo(selectedLogoPath, logoFileName);
      }

      const payload = {
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
        city: city.trim() || null,
        logo_url: logoPath,
        is_active: isActive,
      };

      if (isEdit && id) {
        // ✅ Update Case
        await dispatch(updateCompany({ id: Number(id), ...payload })).unwrap();
        dispatch(showToast({ type: "success", message: "Company updated successfully!" }));
        // Yahan se navigate hata diya taake page par hi rahe
      } else {
        // ✅ Create Case
        const response = await dispatch(registerCompany(payload)).unwrap();
        dispatch(showToast({ type: "success", message: "Company created successfully!" }));

        // ✅ Naya ID milne par URL ko Edit mode mein badal dein
        if (response && response.id) {
          navigate(`/company/edit/${response.id}`, { replace: true });
        }
      }

      // navigate("/company"); // ❌ Yeh line hata di hai

    } catch (err: any) {
      console.error("Action failed:", err);
      dispatch(showToast({ type: "error", message: err?.message || "Failed to save company." }));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================
  // Delete
  // ============================================================
  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteCompany(Number(id))).unwrap();
      dispatch(showToast({ type: "success", message: "Company deleted successfully!" }));
      navigate("/company");
    } catch (err: any) {
      console.error("Delete failed:", err);
      dispatch(showToast({ type: "error", message: err?.message || "Failed to delete company." }));
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  // ============================================================
  // Reset
  // ============================================================
  const handleReset = () => {
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setIsActive(true);
    setTouched(false);
    setEmailErr(false);
    setEmailErrMsg("");
    setPhoneErr(false);
    setPhoneErrMsg("");
    setSelectedLogoPath(null);
    setLogoPreview(null);
    setLogoFileName("");
    setUploadedLogoPath("");
  };

  // ============================================================
  // Render
  // ============================================================
  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/company")}
            className="p-1.5 rounded-lg border border-border-col text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title="Back to Companies"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
              {isEdit ? "Edit Company" : "Create New Company"}
            </h1>
            <p className="text-xs text-text-muted">
              {isEdit
                ? `Updating company profile for ID: #${id}`
                : "Add a new company record"}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {isEdit && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
            >
              <FaTrash className="text-[10px]" /> Delete Company
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isSubmitting
              ? "Saving..."
              : isEdit
                ? "Update Company"
                : "Save Company"}
          </button>
        </div>
      </div>

      {/* MAIN FORM CARD */}
      <form
        onSubmit={handleSave}
        className="w-full bg-card-bg rounded-xl border border-border-col shadow-xs overflow-hidden"
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="border-b border-border-col pb-3">
            <h2 className="text-sm font-semibold text-text-main">Company Information</h2>
            <p className="text-xs text-text-muted">Provide all company details and contact info.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Company Name */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaBuilding className="text-text-muted" /> Company Name <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(nameErr)}
                placeholder="e.g. Acme Corporation"
              />
              {nameErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">Company name is required.</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaEnvelope className="text-text-muted" /> Email
                </span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailErr) {
                    setEmailErr(false);
                    setEmailErrMsg("");
                  }
                }}
                onBlur={handleEmailBlur}
                className={inputClass(emailErr)}
                placeholder="info@company.com"
              />
              {emailErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">{emailErrMsg}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaPhone className="text-text-muted" /> Phone
                </span>
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (phoneErr) {
                    setPhoneErr(false);
                    setPhoneErrMsg("");
                  }
                }}
                onBlur={handlePhoneBlur}
                className={inputClass(phoneErr)}
                placeholder="+92-300-1234567"
              />
              {phoneErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">{phoneErrMsg}</p>
              )}
            </div>

            {/* City */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaCity className="text-text-muted" /> City
                </span>
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass()}
                placeholder="Lahore"
              />
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaMapMarkerAlt className="text-text-muted" /> Address
                </span>
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={inputClass()}
                placeholder="123 Main Street, Area"
              />
            </div>

            {/* Logo Upload */}
            {/* Logo Upload Section */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaImage className="text-text-muted" /> Company Logo
                </span>
              </label>
              <div className="flex items-center gap-4 flex-wrap">
                <button
                  type="button"
                  onClick={handleLogoPick}
                  className="px-4 py-2 text-xs font-medium text-orange-600 bg-orange-50 rounded-lg border border-orange-200 hover:bg-orange-100 transition-all dark:bg-orange-900/20 dark:border-orange-900/50 dark:text-orange-400"
                >
                  Choose Logo Image
                </button>

                {/* ✅ Image Preview Logic Fix */}
                {(logoPreview || uploadedLogoPath) && (
                  <img
                    src={
                      logoPreview
                        ? logoPreview
                        : uploadedLogoPath
                          ? convertFileSrc(uploadedLogoPath)
                          : ""
                    }
                    alt="Preview"
                    className="w-12 h-12 rounded object-cover border border-border-col"
                  />
                )}

                {(selectedLogoPath || uploadedLogoPath) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLogoPath(null);
                      setLogoPreview(null);
                      setLogoFileName("");
                      setUploadedLogoPath("");
                    }}
                    className="text-xs text-red-500 hover:text-red-700 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              {/* ✅ Path ka text hata dein, ya sirf filename dikhayein */}
              {selectedLogoPath && (
                <p className="text-[10px] text-text-muted mt-1">Selected: {logoFileName}</p>
              )}
            </div>

            {/* Status Toggle */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaToggleOn className="text-text-muted" /> Status
                </span>
              </label>
              <div className="flex items-center gap-3 pt-1">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600 dark:peer-checked:bg-orange-500"></div>
                </label>
                <span className="text-xs font-semibold text-text-main">
                  {isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Company"
        itemName={name}
        message={`Are you sure you want to delete company "${name}"? This action cannot be undone.`}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default Company_create_update;