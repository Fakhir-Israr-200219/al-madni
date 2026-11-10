import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createRole,
  updateRole,
  deleteRole,
  fetchAllRoles,
  fetchRoleById,
} from "../../app/Slices/roleSlice";
import { showToast } from "../../app/Slices/toastSlice";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaUserShield,
  FaAlignLeft,
  FaToggleOn,
  FaTrash,
} from "react-icons/fa";

const Role_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { roles } = useSelector((state: RootState) => state.role);

  // Form Inputs State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [touched, setTouched] = useState(false);

  // Delete Confirmation Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Pre-fill form if Edit Mode
  useEffect(() => {
    if (isEdit && id) {
      const existingRole = roles.find((r) => r.id === Number(id));
      if (existingRole) {
        setName(existingRole.name);
        setDescription(existingRole.description || "");
        setIsActive(existingRole.is_active);
      } else {
        dispatch(fetchRoleById(Number(id)))
          .unwrap()
          .then((role) => {
            setName(role.name);
            setDescription(role.description || "");
            setIsActive(role.is_active);
          })
          .catch(() => {
            dispatch(fetchAllRoles());
          });
      }
    }
  }, [id, isEdit, roles, dispatch]);

  const nameErr = touched && !name.trim();

  // ✅ Theme Input Class
  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-text-main bg-input-bg rounded-lg border transition-all duration-200 outline-none placeholder:text-text-muted ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

    const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      description: description.trim() === "" ? null : description.trim(),
      is_active: isActive,
    };

    try {
      if (isEdit && id) {
        // ✅ Update Case
        await dispatch(updateRole({ id: Number(id), ...payload })).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Role updated successfully!",
          })
        );
        // Page par hi rahega, navigate nahi karega

      } else {
        // ✅ Create Case
        const response = await dispatch(createRole(payload)).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Role created successfully!",
          })
        );

        // ✅ Naya ID milne par edit page par le jayein
        if (response && response.id) {
          navigate(`/roles/edit/${response.id}`, { replace: true });
        }
      }

      // navigate("/roles"); // ❌ Yeh line hata di hai

    } catch (error: any) {
      console.error("Failed to save role:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to save role. Please try again.",
        })
      );
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteRole(Number(id))).unwrap();
      dispatch(
        showToast({
          type: "success",
          message: "Role deleted successfully!",
        })
      );
      navigate("/roles");
    } catch (error: any) {
      console.error("Failed to delete role:", error);
      dispatch(
        showToast({
          type: "error",
          message: error?.message || "Failed to delete role.",
        })
      );
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const handleReset = () => {
    setName("");
    setDescription("");
    setIsActive(true);
    setTouched(false);
  };

  return (
    <div className="w-full space-y-5 pb-12">
      {/* 1. TOP HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/roles")}
            className="p-1.5 rounded-lg border border-border-col text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title="Back to Roles"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
              {isEdit ? "Edit Role" : "Create New Role"}
            </h1>
            <p className="text-xs text-text-muted">
              {isEdit
                ? `Updating role details for ID: #${id}`
                : "Add a new system role and assign status"}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {isEdit && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
            >
              <FaTrash className="text-[10px]" /> Delete Role
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Role" : "Save Role"}
          </button>
        </div>
      </div>

      {/* 2. MAIN FORM CARD */}
      <form
        onSubmit={handleSave}
        className="w-full bg-card-bg rounded-xl border border-border-col shadow-xs overflow-hidden"
      >
        <div className="p-5 sm:p-6 space-y-5">
          <div className="border-b border-border-col pb-3">
            <h2 className="text-sm font-semibold text-text-main">
              Role Details
            </h2>
            <p className="text-xs text-text-muted">
              Define the role identity and default permissions scope.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Role Name Input */}
            <div>
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaUserShield className="text-text-muted" /> Role Name{" "}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(nameErr)}
                placeholder="e.g. Administrator, Store Manager, Cashier"
              />
              {nameErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Role name is required.
                </p>
              )}
            </div>

            {/* Active Status Switch */}
            <div>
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

            {/* Role Description Input */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaAlignLeft className="text-text-muted" /> Description
                </span>
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputClass()}
                placeholder="Provide a brief summary of what this role does..."
              />
            </div>
          </div>
        </div>
      </form>

      {/* 3. REUSABLE DELETE CONFIRMATION MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Role"
        itemName={name}
        message={`Are you sure you want to delete the role "${name}"? This action cannot be undone and may affect assigned users.`}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default Role_create_update;