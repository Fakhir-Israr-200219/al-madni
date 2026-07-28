import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createCategory,
  updateCategory,
  fetchAllCategories,
} from "../../app/Slices/categorySlice";
import { SuccessToast } from "../../components/SuccessToast"; // Adjust path
import { ErrorToast } from "../../components/ErrorToast";     // Adjust path
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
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

  // Toasts State
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  // Save / Update Handler
  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim()) {
      setErrorMsg("Please enter a category name!");
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim() ? description.trim() : null,
      is_active: isActive,
    };

    try {
      if (isEdit && id) {
        // .unwrap() errors ko catch block me shift karta hai
        await dispatch(updateCategory({ id: Number(id), ...payload })).unwrap();
        setSuccessMsg("Category updated successfully!");
      } else {
        await dispatch(createCategory(payload)).unwrap();
        setSuccessMsg("Category created successfully!");
      }

      // 1.2s baad list view par wapas redirect
      setTimeout(() => {
        navigate("/categories");
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save category. Please try again.");
    }
  };

  const handleReset = () => {
    setName("");
    setDescription("");
    setIsActive(true);
    setTouched(false);
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  return (
    <div className="w-full space-y-5 pb-12 relative">
      {/* Toast Render Area */}
      {successMsg && (
        <SuccessToast
          message={successMsg}
          onClose={() => setSuccessMsg(null)}
        />
      )}

      {errorMsg && (
        <ErrorToast
          message={errorMsg}
          onClose={() => setErrorMsg(null)}
        />
      )}

      {/* TOP HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/categories")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all cursor-pointer"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Category" : "Create New Category"}
            </h1>
            <p className="text-xs text-gray-400">
              {isEdit
                ? `Updating category ID: #${id}`
                : "Add a new inventory category"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold cursor-pointer"
          >
            <FaRedo className="text-[10px]" /> Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Category" : "Save Category"}
          </button>
        </div>
      </div>

      {/* FORM CARD */}
      <form
        onSubmit={handleSave}
        className="w-full bg-white rounded-xl border border-gray-100 shadow-xs p-5 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Category Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Category Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full px-3 py-2 text-xs rounded-lg border outline-none ${
                nameErr ? "border-red-400" : "border-gray-200 focus:border-orange-500"
              }`}
              placeholder="e.g. Beverages"
            />
            {nameErr && (
              <p className="mt-1 text-xs text-red-500">Category name is required.</p>
            )}
          </div>

          {/* Active Status */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Status
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-orange-600 cursor-pointer"
              />
              <span className="text-xs text-gray-700 font-medium">
                {isActive ? "Active" : "Inactive"}
              </span>
            </label>
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 focus:border-orange-500 outline-none"
              placeholder="Category details..."
            />
          </div>
        </div>
      </form>
    </div>
  );
};

export default CategoryCreateUpdate;