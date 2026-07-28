import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createCustomer,
  updateCustomer,
  fetchAllCustomers,
  clearCustomerStatus,
} from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice"; // Update path if different
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaUser,
  FaPhone,
  FaWhatsapp,
  FaEnvelope,
  FaMapMarkerAlt,
  FaCity,
  FaHashtag,
  FaUserTie,
  FaToggleOn,
} from "react-icons/fa";

const Customer_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  // Redux States
  const { customers, statusMsg, error } = useSelector(
    (state: RootState) => state.customer
  );
  // Optional: If you have an employee slice for employee dropdown
  const { employees } = useSelector((state: RootState) => state.employee || { employees: [] });

  // Form Inputs State
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [employeeId, setEmployeeId] = useState<number | "">("");
  const [isActive, setIsActive] = useState(true);
  const [touched, setTouched] = useState(false);

  // Fetch initial data on Mount
  useEffect(() => {
    dispatch(fetchAllCustomers(undefined));
    // Fetch employees if applicable
    if (fetchAllEmployees) {
      dispatch(fetchAllEmployees());
    }
  }, [dispatch]);

  // Pre-fill form if Edit Mode
  useEffect(() => {
    if (isEdit && id) {
      const existing = customers.find((c) => c.id === Number(id));
      if (existing) {
        setName(existing.name);
        setPhone(existing.phone || "");
        setWhatsappNumber(existing.whatsapp_number || "");
        setEmail(existing.email || "");
        setAddress(existing.address || "");
        setArea(existing.area || "");
        setCity(existing.city || "");
        setPostalCode(existing.postal_code || "");
        setEmployeeId(existing.employee_id ?? "");
        setIsActive(existing.is_active);
      }
    }
  }, [id, isEdit, customers]);

  const nameErr = touched && !name.trim();

  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-sm text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  const handleSave = (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      phone: phone.trim() || null,
      whatsapp_number: whatsappNumber.trim() || null,
      email: email.trim() || null,
      address: address.trim() || null,
      area: area.trim() || null,
      city: city.trim() || null,
      postal_code: postalCode.trim() || null,
      employee_id: employeeId ? Number(employeeId) : null,
      is_active: isActive,
    };

    if (isEdit && id) {
      dispatch(updateCustomer({ id: Number(id), ...payload }));
    } else {
      dispatch(createCustomer(payload));
    }

    setTimeout(() => {
      navigate("/customer_list");
    }, 1200);
  };

  const handleReset = () => {
    setName("");
    setPhone("");
    setWhatsappNumber("");
    setEmail("");
    setAddress("");
    setArea("");
    setCity("");
    setPostalCode("");
    setEmployeeId("");
    setIsActive(true);
    setTouched(false);
    dispatch(clearCustomerStatus());
  };

  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/customer_list")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
            title="Back to Customers"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Customer" : "Create New Customer"}
            </h1>
            <p className="text-xs text-gray-400">
              {isEdit
                ? `Updating profile details for ID: #${id}`
                : "Add a new customer profile to your database"}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Customer" : "Save Customer"}
          </button>
        </div>
      </div>

      {/* STATUS NOTIFICATION */}
      {(statusMsg || error) && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            error
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <span>{error || statusMsg}</span>
        </div>
      )}

      {/* MAIN FORM CARD */}
      <form
        onSubmit={handleSave}
        className="w-full bg-white rounded-xl border border-gray-100 shadow-xs overflow-hidden"
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-sm font-semibold text-gray-900">
              Customer Profile & Contact Info
            </h2>
            <p className="text-xs text-gray-400">
              Enter primary identity and contact details.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaUser className="text-gray-400" /> Full Name{" "}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(nameErr)}
                placeholder="e.g. John Doe, Ali Khan"
              />
              {nameErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Customer name is required.
                </p>
              )}
            </div>

            {/* Assigned Employee */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaUserTie className="text-gray-400" /> Assigned Employee
                </span>
              </label>
              <select
                value={employeeId}
                onChange={(e) =>
                  setEmployeeId(e.target.value ? Number(e.target.value) : "")
                }
                className={inputClass()}
              >
                <option value="">-- Unassigned --</option>
                {employees?.map((emp: any) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name || emp.full_name} (ID: #{emp.id})
                  </option>
                ))}
              </select>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaPhone className="text-gray-400" /> Phone Number
                </span>
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass()}
                placeholder="e.g. +92 300 1234567"
              />
            </div>

            {/* WhatsApp */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaWhatsapp className="text-gray-400" /> WhatsApp Number
                </span>
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className={inputClass()}
                placeholder="e.g. +92 300 1234567"
              />
            </div>

            {/* Email */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaEnvelope className="text-gray-400" /> Email Address
                </span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass()}
                placeholder="e.g. customer@example.com"
              />
            </div>
          </div>

          <div className="border-b border-gray-100 pt-3 pb-3">
            <h2 className="text-sm font-semibold text-gray-900">
              Address & Location Details
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Street Address */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaMapMarkerAlt className="text-gray-400" /> Street Address
                </span>
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={inputClass()}
                placeholder="e.g. Shop #12, Commercial Market, Main Blvd"
              />
            </div>

            {/* Area */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaMapMarkerAlt className="text-gray-400" /> Area / Suburb
                </span>
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className={inputClass()}
                placeholder="e.g. Gulberg, Saddar"
              />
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
                placeholder="e.g. Karachi, Lahore"
              />
            </div>

            {/* Postal Code */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaHashtag className="text-gray-400" /> Postal Code
                </span>
              </label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className={inputClass()}
                placeholder="e.g. 75500"
              />
            </div>

            {/* Status Switch */}
            <div className="flex items-end">
              <label className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg border border-gray-200 bg-gray-50/50 cursor-pointer hover:bg-gray-100/60 transition-colors w-full">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-orange-600 rounded border-gray-300 focus:ring-orange-500 accent-orange-600 cursor-pointer"
                />
                <span className="text-xs font-medium text-gray-800 flex items-center gap-1.5">
                  <FaToggleOn className="text-gray-400" /> Active Customer
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* BOTTOM FOOTER BAR */}
        <div className="px-5 py-3 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate("/customer_list")}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Customer" : "Save Customer"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Customer_create_update;






