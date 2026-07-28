import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createEmployee,
  updateEmployee,
  fetchAllEmployees,
  fetchEmployeeById,
} from "../../app/Slices/employeeSlice";
import { fetchAllRoles } from "../../app/Slices/roleSlice";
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
} from "react-icons/fa";

const Employee_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { employees } = useSelector((state: RootState) => state.employee);
  const { roles } = useSelector((state: RootState) => state.role);

  // Form Inputs State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [roleId, setRoleId] = useState<number | "">("");
  const [pinCode, setPinCode] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [touched, setTouched] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Load roles dropdown if empty
  useEffect(() => {
    if (roles.length === 0) {
      dispatch(fetchAllRoles());
    }
  }, [dispatch, roles.length]);

  // Pre-fill form on Edit Mode
  useEffect(() => {
    if (isEdit && id) {
      const existing = employees.find((e) => e.id === Number(id));
      if (existing) {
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
  const emailErr = touched && email.trim() !== "" && !/\S+@\S+\.\S+/.test(email);

  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim() || emailErr) return;

    const payload = {
      name: name.trim(),
      email: email.trim() === "" ? null : email.trim(),
      phone: phone.trim() === "" ? null : phone.trim(),
      role_id: roleId === "" ? null : Number(roleId),
      pin_code: pinCode.trim() === "" ? null : pinCode.trim(),
      is_active: isActive,
    };

    try {
      if (isEdit && id) {
        await dispatch(
          updateEmployee({ id: Number(id), ...payload })
        ).unwrap();
        setStatusMsg("Employee updated successfully!");
      } else {
        await dispatch(createEmployee(payload)).unwrap();
        setStatusMsg("Employee created successfully!");
      }

      setTimeout(() => {
        navigate("/employees");
      }, 1000);
    } catch (error) {
      console.error("Failed to save employee:", error);
    }
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setPhone("");
    setRoleId("");
    setPinCode("");
    setIsActive(true);
    setTouched(false);
    setStatusMsg("");
  };

  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/employees")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
            title="Back to Employees"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Employee" : "Create New Employee"}
            </h1>
            <p className="text-xs text-gray-400">
              {isEdit
                ? `Updating employee profile for ID: #${id}`
                : "Add a new staff member and set POS credentials"}
            </p>
          </div>
        </div>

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
            {isEdit ? "Update Employee" : "Save Employee"}
          </button>
        </div>
      </div>

      {/* STATUS NOTIFICATION */}
      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl border text-xs font-medium bg-emerald-50 border-emerald-200 text-emerald-800">
          <span>{statusMsg}</span>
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
              Personal & Work Details
            </h2>
            <p className="text-xs text-gray-400">
              Enter staff contact details and assign role-based system permissions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Employee Name Input */}
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaUserTie className="text-gray-400" /> Full Name{" "}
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

            {/* Active Status Switch */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaToggleOn className="text-gray-400" /> Account Status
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

            {/* Email Input */}
            <div>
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
                placeholder="e.g. john@example.com"
              />
              {emailErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Invalid email format.
                </p>
              )}
            </div>

            {/* Phone Input */}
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
                placeholder="e.g. +1 234 567 890"
              />
            </div>

            {/* Assigned Role Select */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaUserShield className="text-gray-400" /> Assigned Role
                </span>
              </label>
              <select
                value={roleId}
                onChange={(e) =>
                  setRoleId(e.target.value === "" ? "" : Number(e.target.value))
                }
                className={inputClass()}
              >
                <option value="">-- Select System Role --</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>

            {/* POS PIN Code Input */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaKey className="text-gray-400" /> POS Security PIN Code
                </span>
              </label>
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                className={inputClass()}
                placeholder="e.g. 1234"
              />
              <p className="mt-1 text-[11px] text-gray-400">
                Used for quick employee login on POS checkout terminal.
              </p>
            </div>
          </div>
        </div>

        {/* BOTTOM FOOTER BAR */}
        <div className="px-5 py-3 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate("/employees")}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Employee" : "Save Employee"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Employee_create_update;