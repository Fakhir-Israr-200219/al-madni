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
import { FaArrowLeft } from "react-icons/fa";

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

  // Fetch Companies on Mount (for Company Dropdown)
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
    `w-full px-4 py-2.5 rounded-xl border text-sm text-gray-700 outline-none transition-all bg-gray-50 focus:bg-white ${
      err
        ? "border-red-400 focus:border-red-400"
        : "border-gray-300 focus:border-teal-500"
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
    <div className="space-y-6 pb-10">
      {/* TOP BAR */}
      <div className="bg-white rounded-xl shadow-sm px-6 py-4 flex items-center justify-between flex-wrap gap-3 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/brand_list")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 text-gray-600 text-sm hover:bg-gray-50"
          >
            <FaArrowLeft className="text-sm" /> Back
          </button>
          <h2 className="text-lg font-semibold text-gray-800">
            {isEdit ? `Edit Brand (ID: ${id})` : "New Brand"}
          </h2>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 text-sm hover:bg-gray-50"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition-all"
            style={{
              background: "linear-gradient(to right, #f97316, #ea580c)",
            }}
          >
            {isEdit ? "Update Brand" : "Save Brand"}
          </button>
        </div>
      </div>

      {/* STATUS MESSAGE */}
      {statusMsg && (
        <div
          className="px-5 py-3 rounded-xl border text-sm"
          style={{
            backgroundColor: statusColor === "green" ? "#f0fdf4" : "#fff7ed",
            borderColor: statusColor === "green" ? "#bbf7d0" : "#ffedd5",
            color: statusColor === "green" ? "#15803d" : "#c2410c",
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* FORM CARD */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl shadow-sm overflow-hidden p-6 space-y-8"
      >
        <h3 className="text-base font-semibold text-gray-800 border-b border-gray-200 pb-2">
          Brand Information
        </h3>

        {/* Brand Name */}
        <div className="grid md:grid-cols-4 gap-4 items-start">
          <label className="md:col-span-1 text-sm font-medium text-gray-700 text-right pt-2.5">
            Brand Name <span className="text-red-500">*</span>
          </label>
          <div className="md:col-span-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched(true)}
              className={inputClass(nameErr)}
              placeholder="Enter brand name"
            />
            {nameErr && (
              <p className="mt-1 text-xs text-red-600">
                This is a required field.
              </p>
            )}
          </div>
        </div>

        {/* Select Company Dropdown */}
        <div className="grid md:grid-cols-4 gap-4 items-start">
          <label className="md:col-span-1 text-sm font-medium text-gray-700 text-right pt-2.5">
            Select Company <span className="text-red-500">*</span>
          </label>
          <div className="md:col-span-3">
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value ? Number(e.target.value) : "")}
              onBlur={() => setTouched(true)}
              className={inputClass(companyErr)}
            >
              <option value="">-- Select a Company --</option>
              {companies.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name} (ID: {comp.id})
                </option>
              ))}
            </select>
            {companyErr && (
              <p className="mt-1 text-xs text-red-600">
                Please select a company.
              </p>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="grid md:grid-cols-4 gap-4 items-start">
          <label className="md:col-span-1 text-sm font-medium text-gray-700 text-right pt-2.5">
            Description
          </label>
          <div className="md:col-span-3">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={`${inputClass()} resize-none`}
              placeholder="Enter brand description (Optional)"
            />
          </div>
        </div>

        {/* Status Checkbox */}
        <div className="grid md:grid-cols-4 gap-4 items-center">
          <label className="md:col-span-1 text-sm font-medium text-gray-700 text-right">
            Status
          </label>
          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-teal-500 rounded cursor-pointer"
            />
            <label htmlFor="isActive" className="text-sm text-gray-700 cursor-pointer">
              Active Brand
            </label>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Brand_create_update;