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
  const [logoUrl, setLogoUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ✅ Error states
  const [emailErr, setEmailErr] = useState(false);
  const [emailErrMsg, setEmailErrMsg] = useState("");
  const [phoneErr, setPhoneErr] = useState(false);
  const [phoneErrMsg, setPhoneErrMsg] = useState("");

  // Delete Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch companies if needed (for prefill)
  useEffect(() => {
    if (isEdit && id) {
      const existing = companies.find((c) => c.id === Number(id));
      if (existing) {
        setName(existing.name);
        setEmail(existing.email || "");
        setPhone(existing.phone || "");
        setAddress(existing.address || "");
        setCity(existing.city || "");
        setLogoUrl(existing.logo_url || "");
        setIsActive(existing.is_active);
      } else {
        dispatch(fetchCompanies());
      }
    }
  }, [id, isEdit, companies, dispatch]);

  // ✅ Email validation function
  const validateEmail = (email: string): boolean => {
    if (!email.trim()) return true;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // ✅ Phone validation function
  const validatePhone = (phone: string): boolean => {
    if (!phone.trim()) return true;
    // Allow: +, digits, spaces, hyphens, parentheses, dots
    const phoneRegex = /^[+\d\s\-().]{7,20}$/;
    return phoneRegex.test(phone.trim());
  };

  // ✅ Handle email blur
  const handleEmailBlur = () => {
    if (email.trim() && !validateEmail(email)) {
      setEmailErr(true);
      setEmailErrMsg("Please enter a valid email address.");
    } else {
      setEmailErr(false);
      setEmailErrMsg("");
    }
  };

  // ✅ Handle phone blur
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

  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-sm text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  // SAVE / UPDATE
  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    // ✅ Validate email before submit
    if (email.trim() && !validateEmail(email)) {
      setEmailErr(true);
      setEmailErrMsg("Please enter a valid email address.");
      return;
    }

    // ✅ Validate phone before submit
    if (phone.trim() && !validatePhone(phone)) {
      setPhoneErr(true);
      setPhoneErrMsg("Please enter a valid phone number (e.g., +92-300-1234567).");
      return;
    }

    if (!name.trim() || isSubmitting) return;

    setIsSubmitting(true);

    const payload = {
      name: name.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      city: city.trim() || null,
      logo_url: logoUrl.trim() || null,
      is_active: isActive,
    };

    try {
      if (isEdit && id) {
        await dispatch(
          updateCompany({
            id: Number(id),
            ...payload,
          })
        ).unwrap();
        dispatch(showToast({ type: "success", message: "Company updated successfully!" }));
      } else {
        await dispatch(registerCompany(payload)).unwrap();
        dispatch(showToast({ type: "success", message: "Company created successfully!" }));
      }
      navigate("/company");
    } catch (err: any) {
      console.error("Action failed:", err);
      let errorMsg = err?.message || "Failed to save company. Please try again.";

      // ✅ Check if error is about email or phone
      if (errorMsg.toLowerCase().includes("email")) {
        setEmailErr(true);
        setEmailErrMsg(errorMsg);
      } else if (errorMsg.toLowerCase().includes("phone")) {
        setPhoneErr(true);
        setPhoneErrMsg(errorMsg);
      }

      dispatch(showToast({ type: "error", message: errorMsg }));
    } finally {
      setIsSubmitting(false);
    }
  };

  // DELETE
  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteCompany(Number(id))).unwrap();
      dispatch(showToast({ type: "success", message: "Company deleted successfully!" }));
      navigate("/company");
    } catch (err: any) {
      console.error("Delete failed:", err);
      dispatch(
        showToast({
          type: "error",
          message: err?.message || "Failed to delete company.",
        })
      );
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setLogoUrl("");
    setIsActive(true);
    setTouched(false);
    setEmailErr(false);
    setEmailErrMsg("");
    setPhoneErr(false);
    setPhoneErrMsg("");
  };

  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/company")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
            title="Back to Companies"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Company" : "Create New Company"}
            </h1>
            <p className="text-xs text-gray-400">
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <FaTrash className="text-[10px]" /> Delete Company
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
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
        className="w-full bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden"
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-sm font-semibold text-gray-900">Company Information</h2>
            <p className="text-xs text-gray-400">Provide all company details and contact info.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Company Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaBuilding className="text-gray-400" /> Company Name <span className="text-red-500">*</span>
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
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaEnvelope className="text-gray-400" /> Email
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

            {/* Phone - With Validation */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaPhone className="text-gray-400" /> Phone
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
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaCity className="text-gray-400" /> City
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

            {/* Address (full width) */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaMapMarkerAlt className="text-gray-400" /> Address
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

            {/* Logo URL (full width) */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaImage className="text-gray-400" /> Logo URL
                </span>
              </label>
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                className={inputClass()}
                placeholder="https://example.com/logo.png"
              />
            </div>

            {/* Status Toggle */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaToggleOn className="text-gray-400" /> Status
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
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-600"></div>
                </label>
                <span className="text-xs font-semibold text-gray-700">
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