import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  fetchAllCategories,
} from "../../app/Slices/categorySlice";
import { showToast } from "../../app/Slices/toastSlice";
import ConfirmDeleteModal from "../../components/ConfirmDeleteModal";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaTrash,
  FaToggleOn,
} from "react-icons/fa";

const CategoryCreateUpdate = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { categories } = useSelector((state: RootState) => state.category);

  // Form State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [touched, setTouched] = useState(false);

  // Delete Modal & Deleting State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Pre-fill Data for Edit Mode
  useEffect(() => {
    if (isEdit && id) {
      const existing = categories.find((c) => c.id === Number(id));
      if (existing) {
        setName(existing.name);
        setDescription(existing.description || "");
        setIsActive(existing.is_active);
      } else {
        dispatch(fetchAllCategories());
      }
    }
  }, [id, isEdit, categories, dispatch]);

  const nameErr = touched && !name.trim();

  // ✅ Theme Input Class
  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-text-main bg-input-bg rounded-lg border transition-all duration-200 outline-none placeholder:text-text-muted ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-border-col focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  // Save / Update Handler
    const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim()) {
      dispatch(
        showToast({
          type: "error",
          message: "Please enter a category name!",
        })
      );
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim() ? description.trim() : null,
      is_active: isActive,
    };

    try {
      if (isEdit && id) {
        // ✅ Update Case
        await dispatch(updateCategory({ id: Number(id), ...payload })).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Category updated successfully!",
          })
        );
        // Yahan se navigate hata diya taake list par wapis na jaye
        
      } else {
        // ✅ Create Case
        const response = await dispatch(createCategory(payload)).unwrap();
        
        dispatch(
          showToast({
            type: "success",
            message: "Category created successfully!",
          })
        );

        // ✅ Naya ID milne par URL ko Edit (Update) mode mein badal dein
        if (response && response.id) {
          navigate(`/categories/edit/${response.id}`, { replace: true });
        }
      }
      
      // navigate("/categories"); // ❌ Yeh line hata di hai

    } catch (err: any) {
      dispatch(
        showToast({
          type: "error",
          message: err?.message || "Failed to save category. Please try again.",
        })
      );
    }
  };

  // Delete Handler
  const handleDelete = async () => {
    if (!id) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteCategory(Number(id))).unwrap();
      setShowDeleteModal(false);

      dispatch(
        showToast({
          type: "success",
          message: "Category deleted successfully!",
        })
      );

      navigate("/categories");
    } catch (err: any) {
      dispatch(
        showToast({
          type: "error",
          message: err?.message || "Failed to delete category. Please try again.",
        })
      );
      setShowDeleteModal(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReset = () => {
    setName("");
    setDescription("");
    setIsActive(true);
    setTouched(false);
  };

  return (
    <div className="w-full space-y-5 pb-12 relative">
      {/* TOP HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/categories")}
            className="p-1.5 rounded-lg border border-border-col text-text-muted hover:text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
              {isEdit ? "Edit Category" : "Create New Category"}
            </h1>
            <p className="text-xs text-text-muted">
              {isEdit
                ? `Updating category ID: #${id}`
                : "Add a new inventory category"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Delete Button (Only in Edit Mode) */}
          {isEdit && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 text-xs font-semibold cursor-pointer transition-all dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
            >
              <FaTrash className="text-[10px]" /> Delete
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-col text-text-main hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer transition-all"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer shadow-xs transition-all"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Category" : "Save Category"}
          </button>
        </div>
      </div>

      {/* FORM CARD */}
      <form
        onSubmit={handleSave}
        className="w-full bg-card-bg rounded-xl border border-border-col shadow-xs p-5 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Category Name */}
          <div>
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              Category Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass(nameErr)}
              placeholder="e.g. Beverages"
            />
            {nameErr && (
              <p className="mt-1 text-xs text-red-500">Category name is required.</p>
            )}
          </div>

          {/* Active Status */}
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

          {/* Description */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputClass()} resize-none`}
              placeholder="Category details..."
            />
          </div>
        </div>
      </form>

      {/* REUSABLE DELETE CONFIRMATION MODAL */}
      <ConfirmDeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="Delete Category"
        itemName={name}
        message={`Are you sure you want to delete the category "${name}"? This action cannot be undone.`}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default CategoryCreateUpdate;