import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createCustomer,
  updateCustomer,
  deleteCustomer,
  fetchAllCustomers,
  fetchCustomerById,
  clearCustomerStatus,
} from "../../app/Slices/customerSlice";
import { fetchAllEmployees } from "../../app/Slices/employeeSlice";
import { showToast } from "../../app/Slices/toastSlice";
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
  FaTrashAlt,
} from "react-icons/fa";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";

const Customer_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  // Redux States
  const { customers } = useSelector((state: RootState) => state.customer);
  const { employees } = useSelector(
    (state: RootState) => state.employee || { employees: [] }
  );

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch initial data on Mount
  useEffect(() => {
    dispatch(fetchAllCustomers(undefined));
    if (employees.length === 0) {
      dispatch(fetchAllEmployees());
    }
  }, [dispatch, employees.length]);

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
      } else {
        dispatch(fetchCustomerById(Number(id)))
          .unwrap()
          .then((cust) => {
            setName(cust.name);
            setPhone(cust.phone || "");
            setWhatsappNumber(cust.whatsapp_number || "");
            setEmail(cust.email || "");
            setAddress(cust.address || "");
            setArea(cust.area || "");
            setCity(cust.city || "");
            setPostalCode(cust.postal_code || "");
            setEmployeeId(cust.employee_id ?? "");
            setIsActive(cust.is_active);
          })
          .catch(() => {
            dispatch(fetchAllCustomers(undefined));
          });
      }
    }
  }, [id, isEdit, customers, dispatch]);

  // Validation Checkers
  const nameErr = touched && !name.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const emailErr = touched && email.trim() !== "" && !emailRegex.test(email.trim());

  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  // SAVE / UPDATE
  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim() || emailErr) {
      dispatch(
        showToast({
          type: "error",
          message: "Please fill in all required fields correctly.",
        })
      );
      return;
    }

    if (isSubmitting) return;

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

    setIsSubmitting(true);

    try {
      if (isEdit && id) {
        await dispatch(
          updateCustomer({ id: Number(id), ...payload })
        ).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Customer updated successfully!",
          })
        );
      } else {
        await dispatch(createCustomer(payload)).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Customer created successfully!",
          })
        );
      }

      // Direct Navigation without extra delay
      navigate("/customers");
    } catch (error: any) {
      console.error("Failed to save customer:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to save customer. Please try again.",
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // DELETE
  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);

    try {
      await dispatch(deleteCustomer(Number(id))).unwrap();
      dispatch(
        showToast({
          type: "success",
          message: "Customer deleted successfully!",
        })
      );
      navigate("/customers");
    } catch (error: any) {
      console.error("Failed to delete customer:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to delete customer.",
        })
      );
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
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
            onClick={() => navigate("/customers")}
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

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>

          {/* Delete Button (Aligned alongside Reset button on Edit Mode) */}
          {isEdit && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <FaTrashAlt className="text-[10px]" /> Delete
            </button>
          )}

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
              ? "Update Customer"
              : "Save Customer"}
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
                <option value="">-- Select Employee --</option>
                {employees?.map((emp: any) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name || emp.full_name}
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
                onBlur={() => setTouched(true)}
                className={inputClass(emailErr)}
                placeholder="e.g. customer@example.com"
              />
              {emailErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Please enter a valid email address.
                </p>
              )}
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

            {/* Account Status Switch */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaToggleOn className="text-gray-400" /> Account Status
                </span>
              </label>
              <div className="flex items-center gap-3 pt-2">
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

      {/* CONFIRM DELETE MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Customer"
        itemName={name}
        message={`Are you sure you want to delete the customer "${name}"? This action cannot be undone.`}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default Customer_create_update;