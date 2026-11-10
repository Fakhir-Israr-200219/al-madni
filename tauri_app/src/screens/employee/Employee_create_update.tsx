import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createEmployee,
  updateEmployee,
  deleteEmployee,
  fetchAllEmployees,
  fetchEmployeeById,
} from "../../app/Slices/employeeSlice";
import { fetchAllRoles } from "../../app/Slices/roleSlice";
import { fetchCompanies } from "../../app/Slices/companySlice"; // ✅ Company fetch
import { showToast } from "../../app/Slices/toastSlice";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaUserTie,
  FaEnvelope,
  FaPhone,
  FaUserShield,
  FaKey,
  FaToggleOn,
  FaTrashAlt,
  FaBuilding, // ✅ Company Icon
} from "react-icons/fa";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import SearchableSelect from "../../components/SearchableSelect";

const Employee_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { employees } = useSelector((state: RootState) => state.employee);
  const { roles } = useSelector((state: RootState) => state.role);
  const { companies } = useSelector((state: RootState) => state.company); // ✅ Company State

  // Form Inputs State
  const [companyId, setCompanyId] = useState<number | "">(""); // ✅ Company ID
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roleId, setRoleId] = useState<number | "">("");
  const [pinCode, setPinCode] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load dropdown data if empty
  useEffect(() => {
    if (roles.length === 0) dispatch(fetchAllRoles());
    if (companies.length === 0) dispatch(fetchCompanies()); // ✅ Fetch Companies
  }, [dispatch, roles.length, companies.length]);

  // Pre-fill form on Edit Mode
  useEffect(() => {
    if (isEdit && id) {
      const existing = employees.find((e) => e.id === Number(id));
      if (existing) {
        setCompanyId(existing.company_id || ""); // ✅ Set Company ID
        setName(existing.name);
        setEmail(existing.email || "");
        setPhone(existing.phone || "");
        setRoleId(existing.role_id || "");
        setPinCode(existing.pin_code || "");
        setIsActive(existing.is_active);
      } else {
        dispatch(fetchEmployeeById(Number(id)))
          .unwrap()
          .then((emp) => {
            setCompanyId(emp.company_id || ""); // ✅ Set Company ID
            setName(emp.name);
            setEmail(emp.email || "");
            setPhone(emp.phone || "");
            setRoleId(emp.role_id || "");
            setPinCode(emp.pin_code || "");
            setIsActive(emp.is_active);
          })
          .catch(() => {
            dispatch(fetchAllEmployees(undefined));
          });
      }
    }
  }, [id, isEdit, employees, dispatch]);

  const nameErr = touched && !name.trim();
  const companyErr = touched && !companyId; // ✅ Company validation
  const emailErr = touched && email.trim() !== "" && !/\S+@\S+\.\S+/.test(email);

  // ✅ Theme Input Class
  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-text-main bg-input-bg rounded-lg border transition-all duration-200 outline-none placeholder:text-text-muted ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  // SAVE / UPDATE
  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim() || !companyId || emailErr || isSubmitting) {
      if (!name.trim() || !companyId || emailErr) {
        dispatch(
          showToast({
            type: "error",
            message: "Please fill in all required fields correctly.",
          })
        );
      }
      return;
    }

    const payload = {
      company_id: Number(companyId), // ✅ Company ID add kiya
      name: name.trim(),
      email: email.trim() === "" ? null : email.trim(),
      phone: phone.trim() === "" ? null : phone.trim(),
      role_id: roleId === "" ? null : Number(roleId),
      pin_code: pinCode.trim() === "" ? null : pinCode.trim(),
      is_active: isActive,
    };

    setIsSubmitting(true);

    try {
      if (isEdit && id) {
        // ✅ Update Case
        await dispatch(
          updateEmployee({ id: Number(id), ...payload })
        ).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Employee updated successfully!",
          })
        );
      } else {
        // ✅ Create Case
        const response = await dispatch(createEmployee(payload)).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Employee created successfully!",
          })
        );

        // ✅ Naya ID milne par Edit mode mein le jayein
        if (response && response.id) {
          await dispatch(fetchAllEmployees(undefined)); // List refresh
          navigate(`/employees/edit/${response.id}`, { replace: true });
        }
      }
    } catch (error: any) {
      console.error("Failed to save employee:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to save employee. Please try again.",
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
      await dispatch(deleteEmployee(Number(id))).unwrap();
      dispatch(
        showToast({
          type: "success",
          message: "Employee deleted successfully!",
        })
      );
      navigate("/employees");
    } catch (error: any) {
      console.error("Failed to delete employee:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to delete employee.",
        })
      );
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleReset = () => {
    setCompanyId(""); // ✅ Reset Company
    setName("");
    setEmail("");
    setPhone("");
    setRoleId("");
    setPinCode("");
    setIsActive(true);
    setTouched(false);
  };

  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/employees")}
            className="p-1.5 rounded-lg border border-border-col text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title="Back to Employees"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
              {isEdit ? "Edit Employee" : "Create New Employee"}
            </h1>
            <p className="text-xs text-text-muted">
              {isEdit
                ? `Updating employee profile for ID: #${id}`
                : "Add a new staff member and set POS credentials"}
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
              <FaTrashAlt className="text-[10px]" /> Delete Employee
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
                ? "Update Employee"
                : "Save Employee"}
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
            <h2 className="text-sm font-semibold text-text-main">
              Personal & Work Details
            </h2>
            <p className="text-xs text-text-muted">
              Enter staff contact details and assign role-based system permissions.
            </p>
          </div>

          {/* 3 COLUMNS GRID LAYOUT */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            
            {/* ✅ Field: Company Select */}
            <div className="md:col-span-3">
              <SearchableSelect
                label="Company"
                options={companies.map((c) => ({ id: c.id, name: c.name }))}
                value={companyId}
                onChange={(val) => setCompanyId(val === "" ? "" : val)}
                placeholder="-- Select Company --"
                required={true}
                error={companyErr}
                errorMessage="Please select a company."
                icon={<FaBuilding className="text-text-muted text-[10px]" />}
              />
            </div>

            {/* Field 1: Employee Name Input */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaUserTie className="text-text-muted" /> Full Name{" "}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(nameErr)}
                placeholder="e.g. John Doe"
              />
              {nameErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Full name is required.
                </p>
              )}
            </div>

            {/* Field 2: Email Input */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaEnvelope className="text-text-muted" /> Email Address
                </span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(emailErr)}
                placeholder="e.g. john@example.com"
              />
              {emailErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Invalid email format.
                </p>
              )}
            </div>

            {/* Field 3: Assigned Role */}
            <div>
              <SearchableSelect
                label="Assigned Role"
                options={roles.map((role) => ({ id: role.id, name: role.name }))}
                value={roleId}
                onChange={(val) => setRoleId(val === "" ? "" : val)}
                placeholder="-- Select System Role --"
                required={false}
                icon={<FaUserShield className="text-text-muted text-[10px]" />}
              />
            </div>

            {/* Field 4: Phone Number */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaPhone className="text-text-muted" /> Phone Number
                </span>
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass()}
                placeholder="e.g. +1 234 567 890"
              />
            </div>

            {/* Field 5: POS Security PIN Code */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaKey className="text-text-muted" /> POS Security PIN Code
                </span>
              </label>
              <input
                type="text"
                maxLength={4}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                className={inputClass()}
                placeholder="e.g. 1234"
              />
              <p className="mt-1 text-[11px] text-text-muted">
                Used for quick employee login on POS checkout terminal.
              </p>
            </div>

            {/* Field 6: Active Status Switch */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaToggleOn className="text-text-muted" /> Account Status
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

      {/* CONFIRM DELETE MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Employee"
        itemName={name}
        message={`Are you sure you want to delete the employee "${name}"? This action cannot be undone.`}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default Employee_create_update;