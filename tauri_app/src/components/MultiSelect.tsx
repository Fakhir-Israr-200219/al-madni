import React, { useState, useEffect, useMemo, useRef } from "react";
import { FaSearch, FaChevronDown } from "react-icons/fa";

export interface MultiSelectOption {
  id: number;
  name: string;
}

export interface MultiSelectProps {
  label: string;
  options: MultiSelectOption[];
  selected: number[];
  onChange: (selected: number[]) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

const MultiSelect: React.FC<MultiSelectProps> = ({
  label,
  options,
  selected,
  onChange,
  placeholder = "Select...",
  icon,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase();
    return options.filter((o) => o.name.toLowerCase().includes(term));
  }, [options, searchTerm]);

  const toggleOption = (id: number) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const selectAll = () => onChange(filteredOptions.map((o) => o.id));
  const clearAll = () => onChange([]);

  const displayText = useMemo(() => {
    if (selected.length === 0) return placeholder;
    if (selected.length === 1) {
      const opt = options.find((o) => o.id === selected[0]);
      return opt ? opt.name : placeholder;
    }
    return `${selected.length} selected`;
  }, [selected, options, placeholder]);

  return (
    <div className="relative" ref={containerRef}>
      <label className="text-[11px] font-semibold text-gray-600 block mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full flex items-center gap-2 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-left outline-none transition-all ${
          disabled
            ? "opacity-50 cursor-not-allowed"
            : "hover:bg-white focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 cursor-pointer"
        }`}
      >
        {icon && <span className="text-gray-400 shrink-0">{icon}</span>}
        <span
          className={`truncate ${
            selected.length === 0 ? "text-gray-400" : "text-gray-800"
          }`}
        >
          {displayText}
        </span>
        <FaChevronDown
          className={`ml-auto text-[10px] text-gray-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-30 mt-1 w-full bg-white rounded-xl shadow-lg border border-gray-100 py-1 max-h-60 overflow-hidden flex flex-col">
          {/* Dropdown Search */}
          <div className="px-2 py-1.5 border-b border-gray-100">
            <div className="relative">
              <FaSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]" />
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-6 pr-2 py-1 bg-gray-50 border border-gray-200 rounded-md text-[11px] outline-none focus:border-orange-500"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between px-2 py-1 border-b border-gray-100">
            <button
              type="button"
              onClick={selectAll}
              className="text-[10px] text-orange-600 hover:text-orange-700 font-medium"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="text-[10px] text-gray-500 hover:text-gray-700 font-medium"
            >
              Clear
            </button>
          </div>

          {/* Options */}
          <div className="overflow-y-auto flex-1 py-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-[11px] text-gray-400 text-center">
                No options
              </div>
            ) : (
              filteredOptions.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 cursor-pointer text-xs text-gray-700"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(opt.id)}
                    onChange={() => toggleOption(opt.id)}
                    className="w-3.5 h-3.5 accent-orange-600 rounded cursor-pointer shrink-0"
                  />
                  <span className="truncate">{opt.name}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiSelect;