import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  registerCompany,
  updateCompany,
  fetchCompanies,
  setStatus,
} from "../../app/Slices/companySlice";
import {
  FaArrowLeft,
  FaCheck,
  FaRedo,
  FaBuilding,
  FaPhone,
} from "react-icons/fa";

// // AutoComplete MultiSelect Dropdown
// const AutoCompleteMultiSelect = ({
//   label,
//   options,
//   selectedValues,
//   onChange,
// }: {
//   label?: string;
//   options: { label: string; value: string }[];
//   selectedValues: string[];
//   onChange: (values: string[]) => void;
// }) => {
//   const [search, setSearch] = useState("");
//   const [isOpen, setIsOpen] = useState(false);

//   const filteredOptions = options.filter((opt) =>
//     opt.label.toLowerCase().includes(search.toLowerCase())
//   );

//   const toggleValue = (value: string) => {
//     const newValues = selectedValues.includes(value)
//       ? selectedValues.filter((v) => v !== value)
//       : [...selectedValues, value];
//     onChange(newValues);
//   };

//   return (
//     <div className="relative">
//       {label && (
//         <label className="text-xs font-semibold text-gray-700 block mb-1">
//           {label} <span className="text-red-500">*</span>
//         </label>
//       )}
//       <div
//         className="w-full px-3.5 py-2 rounded-lg border border-gray-200 bg-gray-50/50 text-xs text-gray-700 flex items-center justify-between cursor-pointer focus-within:border-orange-500 transition-colors"
//         onClick={() => setIsOpen(!isOpen)}
//       >
//         <span>{selectedValues.length} selected</span>
//         <FaChevronDown className="text-gray-400 text-xs" />
//       </div>

//       {isOpen && (
//         <div className="absolute w-full mt-1 bg-white border border-gray-100 rounded-xl shadow-lg max-h-60 overflow-y-auto z-10">
//           <div className="p-2 border-b border-gray-100">
//             <input
//               type="text"
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
//               placeholder="Search tax rates..."
//               className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-xs outline-none focus:border-orange-500"
//               onClick={(e) => e.stopPropagation()}
//             />
//           </div>
//           {filteredOptions.map((opt) => (
//             <div
//               key={opt.value}
//               onClick={() => toggleValue(opt.value)}
//               className="px-3.5 py-2 hover:bg-gray-50 cursor-pointer flex items-center gap-2 text-xs text-gray-700"
//             >
//               <input
//                 type="checkbox"
//                 checked={selectedValues.includes(opt.value)}
//                 readOnly
//                 className="w-3.5 h-3.5 accent-orange-600 rounded cursor-pointer"
//               />
//               {opt.label}
//             </div>
//           ))}
//           {filteredOptions.length === 0 && (
//             <div className="px-3.5 py-2 text-xs text-gray-400">
//               No tax rates found
//             </div>
//           )}
//         </div>
//       )}
//     </div>
//   );
// };

const Company_create_update = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { companies, statusMsg, statusColor } = useSelector(
    (state: RootState) => state.company
  );

  // Form Inputs State
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedRates, setSelectedRates] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);

  // Pre-fill form if Edit Mode
  useEffect(() => {
    if (isEdit && id) {
      const existingCompany = companies.find((c) => c.id === Number(id));
      if (existingCompany) {
        setName(existingCompany.name);
        setPhone(existingCompany.phone || "");
      } else {
        dispatch(fetchCompanies());
      }
    }
  }, [id, isEdit, companies, dispatch]);

  const nameErr = touched && !name.trim();

  const inputClass = (err?: boolean) =>
    `w-full px-3.5 py-2 text-xs text-gray-800 bg-gray-50/50 rounded-lg border transition-all duration-200 focus:bg-white outline-none ${
      err
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    }`;

  const handleSave = (e?: FormEvent) => {
    if (e) e.preventDefault();
    setTouched(true);
    if (!name.trim()) return;

    const phoneVal = phone.trim() === "" ? null : phone;

    if (isEdit && id) {
      dispatch(updateCompany({ id: Number(id), name, phone: phoneVal }));
    } else {
      dispatch(registerCompany({ name, phone: phoneVal }));
    }

    setTimeout(() => {
      navigate("/MagentoTaxRulesList");
    }, 1200);
  };

  const handleReset = () => {
    setName("");
    setPhone("");
    setSelectedRates([]);
    setTouched(false);
    dispatch(setStatus({ msg: "", color: "" }));
  };

  const availableRates = [
    { label: "US-CA-Rate 1", value: "us-ca-rate-1" },
    { label: "US-NY-Rate 1", value: "us-ny-rate-1" },
    { label: "US-MI-Rate 1", value: "us-mi-rate-1" },
    { label: "MY group", value: "my-group" },
    { label: "MY group 2", value: "my-group-2" },
  ];

  return (
    <div className="w-full space-y-5 pb-12">
      {/* TOP HEADER BAR - EXACT MATCH WITH BRAND HEADER */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/MagentoTaxRulesList")}
            className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-all cursor-pointer"
            title="Back to Companies"
          >
            <FaArrowLeft className="text-xs" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
              {isEdit ? "Edit Company" : "Create New Company"}
            </h1>
            <p className="text-xs text-gray-400">
              {isEdit
                ? `Updating company profile for ID: #${id}`
                : "Add a new company record and set tax association"}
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
            {isEdit ? "Update Company" : "Save Company"}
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
              Company Information
            </h2>
            <p className="text-xs text-gray-400">
              Provide general profile details and default tax configuration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Company Name Input */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                <span className="flex items-center gap-1.5">
                  <FaBuilding className="text-gray-400" /> Company Name{" "}
                  <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(true)}
                className={inputClass(nameErr)}
                placeholder="e.g. Acme Corporation, Nestlé Global"
              />
              {nameErr && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  Company name is required.
                </p>
              )}
            </div>

            {/* Phone Number Input */}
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
                placeholder="e.g. +1 555-0198 (Optional)"
              />
            </div>

            
          </div>
        </div>

        {/* BOTTOM FOOTER BAR */}
        <div className="px-5 py-3 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate("/MagentoTaxRulesList")}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaCheck className="text-[10px]" />
            {isEdit ? "Update Company" : "Save Company"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Company_create_update;