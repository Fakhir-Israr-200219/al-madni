import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  createBrand,
  updateBrand,
  fetchBrands,
  setBrandStatus,
} from "../../app/Slices/brandSlice";
import { fetchCompanies } from "../../app/Slices/companySlice";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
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

  const handleSave = (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);

    if (!name.trim() || !companyId) return;

    const descVal = description.trim() === "" ? null : description;

    if (isEdit && id) {
      dispatch(
        updateBrand({
          id: Number(id),
          name,
          description: descVal,
          company_id: Number(companyId),
          is_active: isActive,
        })
      );
    } else {
      dispatch(
        createBrand({
          name,
          description: descVal,
          company_id: Number(companyId),
          is_active: isActive,
        })
      );
    }

    setTimeout(() => {
      navigate("/brand_list");
    }, 1200);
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
            onClick={() => navigate("/brand_list")}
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
            {isEdit ? "Update Brand" : "Save Brand"}
          </button>
        </div>
      </div>

      {/* STATUS NOTIFICATION */}
      {statusMsg && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
            statusColor === "green"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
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
                    {comp.name} (ID: #{comp.id})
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

        {/* BOTTOM FOOTER BAR */}
        <div className="px-5 py-3 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate("/brand_list")}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Brand" : "Save Brand"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Brand_create_update;