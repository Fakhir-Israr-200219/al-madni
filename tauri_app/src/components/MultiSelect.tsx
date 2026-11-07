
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
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;

    const term = searchTerm.toLowerCase();

    return options.filter((o) =>
      o.name.toLowerCase().includes(term)
    );
  }, [options, searchTerm]);

  const toggleOption = (id: number) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const selectAll = () => {
    const newSelected = new Set(selected);

    filteredOptions.forEach((option) => {
      newSelected.add(option.id);
    });

    onChange(Array.from(newSelected));
  };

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
      <label className="block mb-1 text-[11px] font-semibold text-text-muted">
        {label}
      </label>

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setIsOpen(!isOpen);
        }}
        className={`w-full flex items-center gap-2 px-3 py-1.5
          bg-input-bg border border-border-col rounded-lg
          text-xs text-left text-text-main outline-none
          transition-all
          ${
            disabled
              ? "opacity-50 cursor-not-allowed"
              : "hover:border-orange-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20 cursor-pointer"
          }`}
      >
        {icon && (
          <span className="text-text-muted shrink-0">
            {icon}
          </span>
        )}

        <span
          className={`truncate ${
            selected.length === 0
              ? "text-text-muted"
              : "text-text-main"
          }`}
        >
          {displayText}
        </span>

        <FaChevronDown
          className={`ml-auto shrink-0 text-[10px] text-text-muted transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          className="absolute z-30 mt-1 w-full
            bg-card-bg border border-border-col
            rounded-xl shadow-lg py-1
            max-h-60 overflow-hidden flex flex-col"
        >
          {/* Dropdown Search */}
          <div className="px-2 py-1.5 border-b border-border-col">
            <div className="relative">
              <FaSearch
                className="absolute left-2 top-1/2
                  -translate-y-1/2 text-text-muted text-[10px]"
              />

              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-6 pr-2 py-1
                  bg-input-bg border border-border-col
                  rounded-md text-[11px] text-text-main
                  placeholder:text-text-muted
                  outline-none focus:border-orange-500
                  transition-colors"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between
            px-2 py-1 border-b border-border-col">

            <button
              type="button"
              onClick={selectAll}
              className="text-[10px] text-orange-600
                dark:text-orange-400
                hover:text-orange-700
                dark:hover:text-orange-300
                font-medium transition-colors"
            >
              Select All
            </button>

            <button
              type="button"
              onClick={clearAll}
              className="text-[10px] text-text-muted
                hover:text-text-main font-medium
                transition-colors"
            >
              Clear
            </button>
          </div>

          {/* Options */}
          <div className="overflow-y-auto flex-1 py-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-[11px]
                text-text-muted text-center">
                No options
              </div>
            ) : (
              filteredOptions.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2
                    px-3 py-1.5
                    hover:bg-input-bg
                    cursor-pointer text-xs
                    text-text-main transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(opt.id)}
                    onChange={() => toggleOption(opt.id)}
                    className="w-3.5 h-3.5
                      accent-orange-600 rounded
                      cursor-pointer shrink-0"
                  />

                  <span className="truncate">
                    {opt.name}
                  </span>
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
