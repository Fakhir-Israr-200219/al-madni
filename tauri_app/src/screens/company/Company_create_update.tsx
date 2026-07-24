import { useState, useEffect, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store"; // Apne store path adjust karein
import {
  registerCompany,
  updateCompany,
  fetchCompanies,
  setStatus
} from "../../app/Slices/companySlice";
import { FaArrowLeft, FaChevronDown } from "react-icons/fa";

// AutoComplete MultiSelect Dropdown
const AutoCompleteMultiSelect = ({
  label,
  options,
  selectedValues,
  onChange,
}: {
  label?: string;
  options: { label: string; value: string }[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
}) => {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const toggleValue = (value: string) => {
    const newValues = selectedValues.includes(value)
      ? selectedValues.filter((v) => v !== value)
      : [...selectedValues, value];
    onChange(newValues);
  };

  return (
    <div className="relative">
      {label && (
        <label className="text-sm font-medium text-gray-700 block mb-1">
          {label} <span className="text-red-500">*</span>
        </label>
      )}
      <div
        className="w-full px-4 py-2.5 rounded-xl border border-gray-300 bg-gray-50 text-sm text-gray-700 flex items-center justify-between cursor-pointer focus-within:border-teal-500"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{selectedValues.length} selected</span>
        <FaChevronDown className="text-gray-500" />
      </div>

      {isOpen && (
        <div className="absolute w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto z-10">
          <div className="p-2 border-b border-gray-200">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-teal-400"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {filteredOptions.map((opt) => (
            <div
              key={opt.value}
              onClick={() => toggleValue(opt.value)}
              className="px-4 py-2.5 hover:bg-gray-50 cursor-pointer flex items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                checked={selectedValues.includes(opt.value)}
                readOnly
                className="w-4 h-4 accent-teal-500"
              />
              {opt.label}
            </div>
          ))}
          {filteredOptions.length === 0 && (
            <div className="px-4 py-2.5 text-sm text-gray-500">
              No results found
            </div>
          )}
        </div>
      )}
    </div>
  );
};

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
    `w-full px-4 py-2.5 rounded-xl border text-sm text-gray-700 outline-none transition-all bg-gray-50 focus:bg-white
    ${
      err
        ? "border-red-400 focus:border-red-400"
        : "border-gray-300 focus:border-teal-500"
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
    <div className="space-y-6 pb-10">
      {/* TOP BAR */}
      <div className="bg-white rounded-xl shadow-sm px-6 py-4 flex items-center justify-between flex-wrap gap-3 border-b border-gray-100">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/MagentoTaxRulesList")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 text-gray-600 text-sm hover:bg-gray-50"
          >
            <FaArrowLeft className="text-sm" /> Back
          </button>
          <h2 className="text-lg font-semibold text-gray-800">
            {isEdit ? `Edit Company (ID: ${id})` : "New Company"}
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
            {isEdit ? "Update Company" : "Save Company"}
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
          Company Information
        </h3>

        {/* Company Name */}
        <div className="grid md:grid-cols-4 gap-4 items-start">
          <label className="md:col-span-1 text-sm font-medium text-gray-700 text-right pt-2.5">
            Company Name <span className="text-red-500">*</span>
          </label>
          <div className="md:col-span-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched(true)}
              className={inputClass(nameErr)}
              placeholder="Enter company name"
            />
            {nameErr && (
              <p className="mt-1 text-xs text-red-600">
                This is a required field.
              </p>
            )}
          </div>
        </div>

        {/* Phone Number */}
        <div className="grid md:grid-cols-4 gap-4 items-start">
          <label className="md:col-span-1 text-sm font-medium text-gray-700 text-right pt-2.5">
            Phone Number
          </label>
          <div className="md:col-span-3">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass()}
              placeholder="Enter phone number (Optional)"
            />
          </div>
        </div>

        {/* Tax Rate – Multi-Select */}
        <div className="grid md:grid-cols-4 gap-4 items-start">
          <label className="md:col-span-1 text-sm font-medium text-gray-700 text-right pt-2.5">
            Associated Tax Rate
          </label>
          <div className="md:col-span-3 space-y-2">
            <AutoCompleteMultiSelect
              options={availableRates}
              selectedValues={selectedRates}
              onChange={setSelectedRates}
            />
          </div>
        </div>
      </form>
    </div>
  );
};

export default Company_create_update;
