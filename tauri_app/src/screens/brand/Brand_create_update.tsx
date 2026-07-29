import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createBrand,
  updateBrand,
  deleteBrand,
  fetchBrands,
  setBrandStatus,
} from "../../app/Slices/brandSlice";
import { fetchCompanies } from "../../app/Slices/companySlice";
import { showToast } from "../../app/Slices/toastSlice"; // <-- Global Toast Dispatch
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaTrash,
  FaBuilding,
  FaTag,
  FaAlignLeft,
  FaToggleOn,
} from "react-icons/fa";

const Brand_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  // Redux States
  const { brands, statusMsg, statusColor } = useSelector(
    (state: RootState) => state.brand
  );
  const { companies } = useSelector((state: RootState) => state.company);

  // Form Inputs State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [companyId, setCompanyId] = useState<number | "">("");
  const [isActive, setIsActive] = useState(true);
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync Redux statusMsg with Global Toast
  // useEffect(() => {
  //   if (statusMsg) {
  //     dispatch(
  //       showToast({
  //         type: statusColor === "green" ? "success" : "error",
  //         message: statusMsg,
  //       })
  //     );
  //   }
  // }, [statusMsg, statusColor, dispatch]);

  // Fetch Companies on Mount
  useEffect(() => {
    dispatch(fetchCompanies());
  }, [dispatch]);

  // Pre-fill form if Edit Mode
  useEffect(() => {
    if (isEdit && id) {
      const existingBrand = brands.find((b) => b.id === Number(id));
      if (existingBrand) {
        setName(existingBrand.name);
        setDescription(existingBrand.description || "");
        setCompanyId(existingBrand.company_id);
        setIsActive(existingBrand.is_active);
      } else {
        dispatch(fetchBrands());
      }
    }
  }, [id, isEdit, brands, dispatch]);

  const nameErr = touched && !name.trim();
  const companyErr = touched && !companyId;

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

    if (!name.trim() || !companyId || isSubmitting) return;

    const descVal = description.trim() === "" ? null : description;
    setIsSubmitting(true);

    try {
      if (isEdit && id) {
        await dispatch(
          updateBrand({
            id: Number(id),
            name,
            description: descVal,
            company_id: Number(companyId),
            is_active: isActive,
          })
        ).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Brand updated successfully!",
          })
        );
      } else {
        await dispatch(
          createBrand({
            name,
            description: descVal,
            company_id: Number(companyId),
            is_active: isActive,
          })
        ).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Brand created successfully!",
          })
        );
      }

      navigate("/brand");
    } catch (err: any) {
      console.error("Action failed:", err);
      dispatch(
        showToast({
          type: "error",
          message: err?.message || "Failed to save brand. Please try again.",
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // DELETE
  const handleDelete = async () => {
    if (!id || isSubmitting) return;
    if (window.confirm("Are you sure you want to delete this brand?")) {
      setIsSubmitting(true);
      try {
        await dispatch(deleteBrand(Number(id))).unwrap();
        dispatch(
          showToast({
            type: "success",
            message: "Brand deleted successfully!",
          })
        );
        navigate("/brand");
      } catch (err: any) {
        console.error("Delete failed:", err);
        dispatch(
          showToast({
            type: "error",
            message: err?.message || "Failed to delete brand.",
          })
        );
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleReset = () => {
    setName("");
    setDescription("");
    setCompanyId("");
    setIsActive(true);
    setTouched(false);
    dispatch(setBrandStatus({ msg: "", color: "" }));
  };

  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/brand")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
            title="Back to Brands"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Brand" : "Create New Brand"}
            </h1>
            <p className="text-xs text-gray-400">
              {isEdit
                ? `Updating brand properties for ID: #${id}`
                : "Add a new brand and link it to an existing company"}
            </p>
          </div>
        </div>

        {/* Action Buttons (Top Bar Only) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Delete Button (Only in Edit Mode) */}
          {isEdit && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <FaTrash className="text-[10px]" /> Delete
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
            onClick={handleSave}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isSubmitting
              ? "Saving..."
              : isEdit
              ? "Update Brand"
              : "Save Brand"}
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
              General Details
            </h2>
            <p className="text-xs text-gray-400">
              Enter the core details and ownership of the brand.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Brand Name Input */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaTag className="text-gray-400" /> Brand Name{" "}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(nameErr)}
                placeholder="e.g. Nike, Samsung, Nestle"
              />
              {nameErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Brand name is required.
                </p>
              )}
            </div>

            {/* Company Selection Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaBuilding className="text-gray-400" /> Select Company{" "}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <select
                value={companyId}
                onChange={(e) =>
                  setCompanyId(e.target.value ? Number(e.target.value) : "")
                }
                onBlur={() => setTouched(true)}
                className={inputClass(companyErr)}
              >
                <option value="">-- Choose Parent Company --</option>
                {companies.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name}
                  </option>
                ))}
              </select>
              {companyErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Please select a company to link this brand.
                </p>
              )}
            </div>

            {/* Description Area */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaAlignLeft className="text-gray-400" /> Description
                </span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className={`${inputClass()} resize-none`}
                placeholder="Brief details about the brand's target audience or products..."
              />
            </div>

            {/* Status Switch / Checkbox */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaToggleOn className="text-gray-400" /> Brand Status
                </span>
              </label>
              <label className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg border border-gray-200 bg-gray-50/50 cursor-pointer hover:bg-gray-100/60 transition-colors">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-orange-600 rounded border-gray-300 focus:ring-orange-500 accent-orange-600 cursor-pointer"
                />
                <span className="text-xs font-medium text-gray-800">
                  Active Brand
                </span>
              </label>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Brand_create_update;