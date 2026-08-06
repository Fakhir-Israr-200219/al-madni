// src/components/SearchableSelect.tsx
import React, { useState, useRef, useEffect } from 'react';
import { FaChevronDown, FaTimes, FaSearch } from 'react-icons/fa';

interface Option {
  id: number;
  name: string;
}

interface SearchableSelectProps {
  label: string;
  options: Option[];
  value: number | ""; // ✅ "" instead of null
  onChange: (value: number | "") => void; // ✅ "" instead of null
  placeholder?: string;
  required?: boolean;
  error?: boolean;
  errorMessage?: string;
  icon?: React.ReactNode;
  parentName?: string;
  emptyMessage?: string; // ✅ Custom message when no options
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  label,
  options,
  value,
  onChange,
  placeholder = "Search...",
  required = false,
  error = false,
  errorMessage = "Please select an option",
  icon,
  parentName,
  emptyMessage = "No options available",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.id === value);

  const filteredOptions = options.filter((opt) =>
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm("");
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === "Enter" || e.key === "ArrowDown") {
        e.preventDefault();
        setIsOpen(true);
        setSearchTerm("");
        setTimeout(() => inputRef.current?.focus(), 50);
      }
      return;
    }

    switch (e.key) {
      case "Escape":
        e.preventDefault();
        setIsOpen(false);
        setSearchTerm("");
        setHighlightedIndex(-1);
        break;
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : prev
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          const selected = filteredOptions[highlightedIndex];
          onChange(selected.id);
          setIsOpen(false);
          setSearchTerm("");
          setHighlightedIndex(-1);
        }
        break;
    }
  };

  const handleSelect = (option: Option) => {
    onChange(option.id);
    setIsOpen(false);
    setSearchTerm("");
    setHighlightedIndex(-1);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(""); // ✅ Empty string instead of null
    setIsOpen(false);
    setSearchTerm("");
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const hasOptions = options.length > 0;

  // ✅ Check if parent is required and options are empty
  const showParentMessage = !hasOptions && parentName;

  return (
    <div className="flex flex-col gap-1 w-full" ref={wrapperRef}>
      <label className="text-[11px] font-semibold text-gray-600 flex items-center gap-1.5">
        {icon}
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>

      <div className="relative">
        <div
          className={`
            w-full px-3.5 py-2 text-sm text-gray-800 bg-gray-50/50 rounded-lg border 
            transition-all duration-200 cursor-pointer
            flex items-center justify-between gap-2
            ${error && !value
              ? "border-red-400 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100"
              : "border-gray-200 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-100"
            }
            ${!hasOptions ? "bg-gray-100/50 cursor-not-allowed" : ""}
          `}
          onClick={() => {
            if (hasOptions) {
              setIsOpen(!isOpen);
              if (!isOpen) {
                setSearchTerm("");
                setTimeout(() => inputRef.current?.focus(), 50);
              }
            }
          }}
        >
          {isOpen ? (
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="flex-1 bg-transparent outline-none text-sm text-gray-800"
              autoFocus
            />
          ) : (
            <span className={`flex-1 truncate ${!value ? "text-gray-400" : "text-gray-800"}`}>
              {selectedOption?.name || placeholder || `Select ${label}`}
            </span>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {!hasOptions ? (
              <span className="text-[10px] text-gray-400 font-medium">No options</span>
            ) : (
              <>
                {value && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-gray-400 hover:text-red-500 transition-all p-0.5"
                    title="Clear selection"
                  >
                    <FaTimes className="text-[10px]" />
                  </button>
                )}
                <FaChevronDown
                  className={`text-[10px] text-gray-400 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </>
            )}
          </div>
        </div>

        {/* Dropdown List */}
        {isOpen && hasOptions && (
          <div
            ref={listRef}
            className="absolute top-full left-0 right-0 mt-1 z-50 bg-white rounded-lg shadow-lg border border-gray-100 max-h-56 overflow-y-auto py-1"
          >
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-2 text-xs text-gray-400">
                No {label.toLowerCase()} found.
              </p>
            ) : (
              filteredOptions.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelect(option)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`
                    w-full text-left px-3 py-2 text-sm transition-all
                    ${index === highlightedIndex
                      ? "bg-orange-50 text-orange-700"
                      : "text-gray-700 hover:bg-gray-50"
                    }
                    ${option.id === value ? "bg-orange-50/50 text-orange-700 font-medium" : ""}
                  `}
                >
                  {option.name}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* ✅ Error Message */}
      {error && !value && !showParentMessage && (
        <p className="mt-1 text-xs text-red-500 font-medium">
          {errorMessage}
        </p>
      )}

      {/* ✅ Parent Required Message - "Please create a company first" */}
      {showParentMessage && (
        <p className="mt-1 text-xs text-orange-500 font-medium">
          ⚠️ Please create a {parentName} first.
        </p>
      )}

      {/* ✅ Empty Message - "Company not available" */}
      {!hasOptions && !parentName && (
        <p className="mt-1 text-xs text-orange-500 font-medium">
          {emptyMessage}
        </p>
      )}
    </div>
  );
};

export default SearchableSelect;