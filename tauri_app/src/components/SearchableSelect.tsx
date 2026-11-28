// // src/components/SearchableSelect.tsx
// import React, { useState, useRef, useEffect } from 'react';
// import { FaChevronDown, FaTimes } from 'react-icons/fa';

// interface Option {
//   id: number;
//   name: string;
// }

// interface SearchableSelectProps {
//   label: string;
//   options: Option[];
//   value: number | ""; 
//   onChange: (value: number | "") => void; 
//   placeholder?: string;
//   required?: boolean;
//   error?: boolean;
//   errorMessage?: string;
//   icon?: React.ReactNode;
//   parentName?: string;
//   emptyMessage?: string; 
// }

// const SearchableSelect: React.FC<SearchableSelectProps> = ({
//   label,
//   options,
//   value,
//   onChange,
//   placeholder = "Search...",
//   required = false,
//   error = false,
//   errorMessage = "Please select an option",
//   icon,
//   parentName,
//   emptyMessage = "No options available",
// }) => {
//   const [isOpen, setIsOpen] = useState(false);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [highlightedIndex, setHighlightedIndex] = useState(-1);
//   const wrapperRef = useRef<HTMLDivElement>(null);
//   const inputRef = useRef<HTMLInputElement>(null);
//   const listRef = useRef<HTMLDivElement>(null);

//   const selectedOption = options.find((opt) => opt.id === value);

//   const filteredOptions = options.filter((opt) =>
//     opt.name.toLowerCase().includes(searchTerm.toLowerCase())
//   );

//   useEffect(() => {
//     const handleClickOutside = (event: MouseEvent) => {
//       if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
//         setIsOpen(false);
//         setSearchTerm("");
//         setHighlightedIndex(-1);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   const handleKeyDown = (e: React.KeyboardEvent) => {
//     if (!isOpen) {
//       if (e.key === "Enter" || e.key === "ArrowDown") {
//         e.preventDefault();
//         setIsOpen(true);
//         setSearchTerm("");
//         setTimeout(() => inputRef.current?.focus(), 50);
//       }
//       return;
//     }

//     switch (e.key) {
//       case "Escape":
//         e.preventDefault();
//         setIsOpen(false);
//         setSearchTerm("");
//         setHighlightedIndex(-1);
//         break;
//       case "ArrowDown":
//         e.preventDefault();
//         setHighlightedIndex((prev) =>
//           prev < filteredOptions.length - 1 ? prev + 1 : prev
//         );
//         break;
//       case "ArrowUp":
//         e.preventDefault();
//         setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
//         break;
//       case "Enter":
//         e.preventDefault();
//         if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
//           const selected = filteredOptions[highlightedIndex];
//           onChange(selected.id);
//           setIsOpen(false);
//           setSearchTerm("");
//           setHighlightedIndex(-1);
//         }
//         break;
//     }
//   };

//   const handleSelect = (option: Option) => {
//     onChange(option.id);
//     setIsOpen(false);
//     setSearchTerm("");
//     setHighlightedIndex(-1);
//   };

//   const handleClear = (e: React.MouseEvent) => {
//     e.stopPropagation();
//     onChange(""); 
//     setIsOpen(false);
//     setSearchTerm("");
//     setHighlightedIndex(-1);
//     inputRef.current?.focus();
//   };

//   const hasOptions = options.length > 0;
//   const showParentMessage = !hasOptions && parentName;

//   return (
//     <div className="flex flex-col gap-1 w-full" ref={wrapperRef}>
//       {/* ✅ Label Color */}
//       <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
//         {icon}
//         {label}
//         {required && <span className="text-red-500">*</span>}
//       </label>

//       <div className="relative">
//         <div
//           className={`
//             w-full px-3.5 py-2 text-sm bg-input-bg rounded-lg border 
//             transition-all duration-200 cursor-pointer
//             flex items-center justify-between gap-2
//             ${error && !value
//               ? "border-red-400 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100"
//               : "border-border-col focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-100"
//             }
//             ${!hasOptions ? "opacity-60 cursor-not-allowed" : ""}
//           `}
//           onClick={() => {
//             if (hasOptions) {
//               setIsOpen(!isOpen);
//               if (!isOpen) {
//                 setSearchTerm("");
//                 setTimeout(() => inputRef.current?.focus(), 50);
//               }
//             }
//           }}
//         >
//           {isOpen ? (
//             <input
//               ref={inputRef}
//               type="text"
//               value={searchTerm}
//               onChange={(e) => setSearchTerm(e.target.value)}
//               onKeyDown={handleKeyDown}
//               placeholder={`Search ${label.toLowerCase()}...`}
//               // ✅ Input Text & Placeholder Color
//               className="flex-1 bg-transparent outline-none text-sm text-text-main placeholder:text-text-muted"
//               autoFocus
//             />
//           ) : (
//             // ✅ Selected Text Color
//             <span className={`flex-1 truncate ${!value ? "text-text-muted" : "text-text-main"}`}>
//               {selectedOption?.name || placeholder || `Select ${label}`}
//             </span>
//           )}

//           <div className="flex items-center gap-1 shrink-0">
//             {!hasOptions ? (
//               <span className="text-[10px] text-text-muted font-medium">No options</span>
//             ) : (
//               <>
//                 {value && (
//                   <button
//                     type="button"
//                     onClick={handleClear}
//                     className="text-text-muted hover:text-red-500 transition-all p-0.5"
//                     title="Clear selection"
//                   >
//                     <FaTimes className="text-[10px]" />
//                   </button>
//                 )}
//                 <FaChevronDown
//                   className={`text-[10px] text-text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
//                 />
//               </>
//             )}
//           </div>
//         </div>

//         {/* Dropdown List */}
//         {isOpen && hasOptions && (
//           <div
//             ref={listRef}
//             // ✅ Dropdown Background & Border
//             className="absolute top-full left-0 right-0 mt-1 z-50 bg-card-bg rounded-lg shadow-lg border border-border-col max-h-56 overflow-y-auto py-1"
//           >
//             {filteredOptions.length === 0 ? (
//               <p className="px-3 py-2 text-xs text-text-muted">
//                 No {label.toLowerCase()} found.
//               </p>
//             ) : (
//               filteredOptions.map((option, index) => (
//                 <button
//                   key={option.id}
//                   type="button"
//                   onClick={() => handleSelect(option)}
//                   onMouseEnter={() => setHighlightedIndex(index)}
//                   className={`
//                     w-full text-left px-3 py-2 text-sm transition-all
//                     ${index === highlightedIndex
//                       ? "bg-orange-50 dark:bg-slate-700 text-orange-700 dark:text-orange-400"
//                       : "text-text-main hover:bg-gray-100 dark:hover:bg-slate-800"
//                     }
//                     ${option.id === value ? "bg-orange-50/50 dark:bg-slate-800/50 text-orange-700 dark:text-orange-400 font-medium" : ""}
//                   `}
//                 >
//                   {option.name}
//                 </button>
//               ))
//             )}
//           </div>
//         )}
//       </div>

//       {error && !value && !showParentMessage && (
//         <p className="mt-1 text-xs text-red-500 font-medium">
//           {errorMessage}
//         </p>
//       )}

//       {showParentMessage && (
//         <p className="mt-1 text-xs text-orange-500 font-medium">
//           ⚠️ Please create a {parentName} first.
//         </p>
//       )}

//       {!hasOptions && !parentName && (
//         <p className="mt-1 text-xs text-orange-500 font-medium">
//           {emptyMessage}
//         </p>
//       )}
//     </div>
//   );
// };

// export default SearchableSelect;


// src/components/SearchableSelect.tsx
import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { FaChevronDown, FaTimes } from "react-icons/fa";

interface Option {
  id: number;
  name: string;
}

interface SearchableSelectProps {
  label: string;
  options: Option[];
  value: number | "";
  onChange: (value: number | "") => void;
  placeholder?: string;
  required?: boolean;
  error?: boolean;
  errorMessage?: string;
  icon?: React.ReactNode;
  parentName?: string;
  emptyMessage?: string;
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
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.id === value);

  const filteredOptions = options.filter((opt) =>
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const recalcPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const panelHeight = 224; // max-h-56
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward =
      spaceBelow < panelHeight + 12 && rect.top > panelHeight + 12;

    setCoords({
      top: openUpward ? rect.top - panelHeight - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    recalcPosition();
    window.addEventListener("scroll", recalcPosition, true);
    window.addEventListener("resize", recalcPosition);
    return () => {
      window.removeEventListener("scroll", recalcPosition, true);
      window.removeEventListener("resize", recalcPosition);
    };
  }, [isOpen, recalcPosition]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideWrapper = wrapperRef.current?.contains(target);
      const insideList = listRef.current?.contains(target);
      if (!insideWrapper && !insideList) {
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
    onChange("");
    setIsOpen(false);
    setSearchTerm("");
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const hasOptions = options.length > 0;
  const showParentMessage = !hasOptions && parentName;

  return (
    <div className="flex flex-col gap-1 w-full" ref={wrapperRef}>
      <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
        {icon}
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>

      <div className="relative">
        <div
          ref={triggerRef}
          className={`
            w-full px-3.5 py-2 text-sm bg-input-bg rounded-lg border 
            transition-all duration-200 cursor-pointer
            flex items-center justify-between gap-2
            ${error && !value
              ? "border-red-400 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100"
              : "border-border-col focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-100"
            }
            ${!hasOptions ? "opacity-60 cursor-not-allowed" : ""}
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
              className="flex-1 bg-transparent outline-none text-sm text-text-main placeholder:text-text-muted"
              autoFocus
            />
          ) : (
            <span className={`flex-1 truncate ${!value ? "text-text-muted" : "text-text-main"}`}>
              {selectedOption?.name || placeholder || `Select ${label}`}
            </span>
          )}

          <div className="flex items-center gap-1 shrink-0">
            {!hasOptions ? (
              <span className="text-[10px] text-text-muted font-medium">No options</span>
            ) : (
              <>
                {value && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-text-muted hover:text-red-500 transition-all p-0.5"
                    title="Clear selection"
                  >
                    <FaTimes className="text-[10px]" />
                  </button>
                )}
                <FaChevronDown
                  className={`text-[10px] text-text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </>
            )}
          </div>
        </div>

        {/* Dropdown List (Portal) */}
        {isOpen &&
          hasOptions &&
          createPortal(
            <div
              ref={listRef}
              style={{
                position: "fixed",
                top: coords.top,
                left: coords.left,
                width: coords.width,
                zIndex: 9999,
              }}
              className="bg-card-bg rounded-lg shadow-lg border border-border-col max-h-56 overflow-y-auto py-1"
            >
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-2 text-xs text-text-muted">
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
                        ? "bg-orange-50 dark:bg-slate-700 text-orange-700 dark:text-orange-400"
                        : "text-text-main hover:bg-gray-100 dark:hover:bg-slate-800"
                      }
                      ${option.id === value ? "bg-orange-50/50 dark:bg-slate-800/50 text-orange-700 dark:text-orange-400 font-medium" : ""}
                    `}
                  >
                    {option.name}
                  </button>
                ))
              )}
            </div>,
            document.body
          )}
      </div>

      {error && !value && !showParentMessage && (
        <p className="mt-1 text-xs text-red-500 font-medium">{errorMessage}</p>
      )}

      {showParentMessage && (
        <p className="mt-1 text-xs text-orange-500 font-medium">
          ⚠️ Please create a {parentName} first.
        </p>
      )}

      {!hasOptions && !parentName && (
        <p className="mt-1 text-xs text-orange-500 font-medium">{emptyMessage}</p>
      )}
    </div>
  );
};

export default SearchableSelect;