import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  fetchAllEmployees,
  fetchEmployeeById,
} from "../../app/Slices/employeeSlice";
import { fetchAllRoles } from "../../app/Slices/roleSlice";
import { fetchCompanies } from "../../app/Slices/companySlice"; // ✅ Company fetch
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";
import { showToast } from "../../app/Slices/toastSlice";
import {
  FaSearch,
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaEdit,
  FaPlus,
  FaTimes,
  FaHashtag,
  FaDownload,
  FaUserTie,
  FaCheckCircle,
  FaTimesCircle,
  FaEnvelope,
  FaPhone,
  FaKey,
  FaBuilding, // ✅ Company icon
} from "react-icons/fa";

interface ColumnVisibility {
  id: boolean;
  name: boolean;
  company: boolean; // ✅ Add kiya
  email: boolean;
  phone: boolean;
  role: boolean;
  pin_code: boolean;
  status: boolean;
  actions: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
  id: true,
  name: true,
  company: true, // ✅ Default true
  email: true,
  phone: true,
  role: true,
  pin_code: true,
  status: true,
  actions: true,
};

const Employee_List = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Redux States
  const { employees, loading } = useSelector((state: RootState) => state.employee);
  const { roles } = useSelector((state: RootState) => state.role);
  const { companies } = useSelector((state: RootState) => state.company); // ✅ Company State

  // Local States
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(""); // ✅ Company Filter
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [searchId, setSearchId] = useState<string>("");
  const [searchedEmployee, setSearchedEmployee] = useState<any | null>(null);
  const [showColumns, setShowColumns] = useState<boolean>(false);

  // Column Visibility State with localStorage Persistence
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>(() => {
    const saved = localStorage.getItem("employee_list_columns");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // ✅ Merge: saved values + missing keys default se
        return { ...DEFAULT_COLUMNS, ...parsed };
      } catch (e) {
        console.error("Failed to parse saved columns", e);
      }
    }
    return DEFAULT_COLUMNS;
  });

  // Save Column Visibility to localStorage
  useEffect(() => {
    localStorage.setItem("employee_list_columns", JSON.stringify(visibleColumns));
  }, [visibleColumns]);

  // Initial Data Fetch
  useEffect(() => {
    dispatch(fetchAllEmployees(undefined));
    if (roles.length === 0) dispatch(fetchAllRoles());
    if (companies.length === 0) dispatch(fetchCompanies()); // ✅ Fetch Companies
  }, [dispatch, roles.length, companies.length]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  // Search By ID Handler
  const handleSearchById = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    try {
      const result = await dispatch(fetchEmployeeById(parseInt(searchId.trim()))).unwrap();
      setSearchedEmployee(result);
      setCurrentPage(1);
    } catch (err) {
      alert("Employee not found with this ID");
      setSearchedEmployee(null);
    }
  };

  // Filtered Data Logic
  const filteredEmployees = useMemo(() => {
    if (searchedEmployee) return [searchedEmployee];

    const query = search.toLowerCase().trim();

    return employees.filter((emp) => {
      const matchesSearch =
        !query ||
        emp.name.toLowerCase().includes(query) ||
        (emp.email && emp.email.toLowerCase().includes(query)) ||
        (emp.phone && emp.phone.toLowerCase().includes(query)) ||
        (emp.role_name && emp.role_name.toLowerCase().includes(query)) ||
        (emp.company_name && emp.company_name.toLowerCase().includes(query)); // ✅ Search company name

      const matchesCompany =
        !selectedCompanyId || emp.company_id === Number(selectedCompanyId); // ✅ Company Filter

      const matchesRole =
        !selectedRoleId || emp.role_id === Number(selectedRoleId);

      const matchesStatus =
        !selectedStatus ||
        (selectedStatus === "active" ? emp.is_active : !emp.is_active);

      return matchesSearch && matchesCompany && matchesRole && matchesStatus;
    });
  }, [employees, searchedEmployee, search, selectedCompanyId, selectedRoleId, selectedStatus]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredEmployees.length / perPage) || 1;
  const paginatedEmployees = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredEmployees.slice(start, start + perPage);
  }, [filteredEmployees, currentPage, perPage]);

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // CSV Exporter
  const handleExportCSV = useCallback(async () => {
  if (filteredEmployees.length === 0) {
    dispatch(
      showToast({ type: "error", message: "No data available to export." })
    );
    return;
  }

  try {
    const headers = ["ID", "Name", "Company", "Email", "Phone", "Role", "PIN Code", "Status"];
    const rows = filteredEmployees.map((e) => [
      e.id,
      `"${e.name.replace(/"/g, '""')}"`,
      `"${(e.company_name || "N/A").replace(/"/g, '""')}"`,
      `"${(e.email || "N/A").replace(/"/g, '""')}"`,
      `"${(e.phone || "N/A").replace(/"/g, '""')}"`,
      `"${(e.role_name || "Unassigned").replace(/"/g, '""')}"`,
      `"${e.pin_code || "N/A"}"`,
      e.is_active ? "Active" : "Inactive",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const path = await save({
      defaultPath: `employees_export_${new Date().toISOString().slice(0, 10)}.csv`,
      filters: [{ name: "CSV", extensions: ["csv"] }],
    });

    // User ne dialog cancel kar diya
    if (!path) return;

    // BOM add kiya taake Excel mein Urdu/special characters sahi dikhein
    const bytes = new TextEncoder().encode("\uFEFF" + csvContent);
    await writeFile(path, bytes);

    dispatch(
      showToast({
        type: "success",
        message: `${filteredEmployees.length} employees exported successfully!`,
      })
    );
  } catch (err) {
    console.error("Export failed:", err);
    dispatch(showToast({ type: "error", message: "Export failed. Please try again." }));
  }
}, [filteredEmployees, dispatch]);

  // ✅ Theme Input Class
  const inputClass = "w-full pl-8 pr-7 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main placeholder:text-text-muted outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all";

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. HEADER BAR */}
      <div className="bg-card-bg rounded-xl px-4 py-2.5 shadow-xs border border-border-col flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-text-main tracking-tight leading-tight">
            Employee Directory
          </h1>
          <p className="text-xs text-text-muted">
            Manage staff profiles, role allocations, POS PIN codes, and system access.
          </p>
        </div>

        <button
          onClick={() => navigate("/employees/create")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Employee
        </button>
      </div>

      {/* 2. FILTER CARD */}
      <div className="bg-card-bg rounded-xl p-3 shadow-xs border border-border-col space-y-3 w-full">
        {/* ROW 1: General Filters */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 w-full">
          {/* Field 1: Search Text */}
          <div className="flex flex-col gap-1 w-full md:col-span-2">
            <label className="text-[11px] font-semibold text-text-muted">Search Text:</label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="text"
                placeholder="Name, Email, Phone, Company..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className={inputClass}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          {/* Field 2: Company Filter */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Company Filter:</label>
            <select
              value={selectedCompanyId}
              onChange={(e) => {
                setSelectedCompanyId(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main font-medium outline-none focus:border-orange-500 transition-all cursor-pointer"
            >
              <option value="">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Field 3: Role Filter */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Role Filter:</label>
            <select
              value={selectedRoleId}
              onChange={(e) => {
                setSelectedRoleId(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main font-medium outline-none focus:border-orange-500 transition-all cursor-pointer"
            >
              <option value="">All Roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ROW 2: Status & Employee ID */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 w-full pt-1 border-t border-border-col">
          {/* Status */}
          <div className="flex flex-col gap-1 w-full">
            <label className="text-[11px] font-semibold text-text-muted">Status Filter:</label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-input-bg border border-border-col rounded-lg text-xs text-text-main font-medium outline-none focus:border-orange-500 transition-all cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          {/* Employee ID Search */}
          <form onSubmit={handleSearchById} className="flex flex-col gap-1 w-full md:col-span-2">
            <label className="text-[11px] font-semibold text-text-muted">Employee ID:</label>
            <div className="relative w-full">
              <FaHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-xs" />
              <input
                type="number"
                placeholder="e.g. 101"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className={inputClass}
              />
            </div>
          </form>

          <div className="hidden md:block"></div>
        </div>

        {/* ROW 3: Action Buttons */}
        <div className="pt-2 border-t border-border-col flex items-center justify-end gap-2 w-full">
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedCompanyId(""); // ✅ Reset Company
              setSelectedRoleId("");
              setSelectedStatus("");
              setSearchId("");
              setSearchedEmployee(null);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 rounded-lg border border-border-col text-text-muted bg-main-bg hover:bg-gray-200 dark:hover:bg-slate-700 active:bg-gray-300 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <FaTimes className="text-[10px]" /> Reset All
          </button>

          {searchedEmployee && (
            <button
              type="button"
              onClick={() => {
                setSearchedEmployee(null);
                setSearchId("");
              }}
              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400"
            >
              <FaTimes className="text-[10px]" /> Clear ID Result
            </button>
          )}

          <button
            type="button"
            onClick={handleSearchById}
            className="px-4 py-1.5 bg-gray-900 dark:bg-slate-700 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 dark:hover:bg-slate-600 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
          >
            Find by ID
          </button>
        </div>
      </div>

      {/* 3. DATA GRID */}
      <div className="bg-card-bg rounded-xl shadow-xs border border-border-col overflow-hidden w-full">
        {/* TOP TOOLBAR */}
        <div className="px-4 py-2 bg-main-bg/50 border-b border-border-col flex items-center justify-between text-xs text-text-muted">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-text-main">{paginatedEmployees.length}</strong> of{" "}
              <strong className="text-text-main">{filteredEmployees.length}</strong> entries
            </span>
            {loading && (
              <span className="text-orange-600 font-medium text-[11px] animate-pulse">
                Updating...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export to CSV"
            >
              <FaDownload className="text-[10px] text-text-muted" /> Export
            </button>

            {/* Columns Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-col text-text-main bg-card-bg text-xs font-semibold hover:bg-gray-100 dark:hover:bg-slate-700 transition-all shadow-2xs cursor-pointer"
              >
                <FaColumns className="text-[10px]" /> Columns{" "}
                <FaChevronDown className="text-[8px] opacity-60" />
              </button>

              {showColumns && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowColumns(false)}
                  />
                  <div className="absolute right-0 top-8 z-20 bg-card-bg rounded-xl shadow-lg border border-border-col p-2 w-44 space-y-1">
                    <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {Object.keys(visibleColumns).map((col) => (
                      <label
                        key={col}
                        className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 text-xs text-text-main cursor-pointer capitalize font-medium"
                      >
                        {col.replace("_", " ")}
                        <input
                          type="checkbox"
                          checked={visibleColumns[col as keyof ColumnVisibility]}
                          onChange={() => toggleColumn(col as keyof ColumnVisibility)}
                          className="w-3.5 h-3.5 rounded accent-orange-600 cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* GRID TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-main-bg/50 border-b border-border-col text-text-muted text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-4 py-2.5">ID</th>}
                {visibleColumns.name && <th className="px-4 py-2.5">Employee</th>}
                {visibleColumns.company && <th className="px-4 py-2.5">Company</th>} {/* ✅ Company Column */}
                {visibleColumns.email && <th className="px-4 py-2.5">Email</th>}
                {visibleColumns.phone && <th className="px-4 py-2.5">Phone</th>}
                {visibleColumns.role && <th className="px-4 py-2.5">Role</th>}
                {visibleColumns.pin_code && <th className="px-4 py-2.5">PIN Code</th>}
                {visibleColumns.status && <th className="px-4 py-2.5">Status</th>}
                {visibleColumns.actions && <th className="px-4 py-2.5 text-right">Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-border-col text-xs text-text-main">
              {paginatedEmployees.map((emp) => (
                <tr
                  key={emp.id}
                  className="hover:bg-orange-50/20 dark:hover:bg-slate-700/50 transition-colors group"
                >
                  {/* ID */}
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-text-muted">
                      #{emp.id}
                    </td>
                  )}

                  {/* NAME */}
                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-text-main text-xs flex items-center gap-1.5">
                        <FaUserTie className="text-orange-500 text-xs" />
                        {emp.name}
                      </div>
                    </td>
                  )}

                  {/* COMPANY */}
                  {visibleColumns.company && (
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-1 text-[11px] font-medium text-text-main">
                        <FaBuilding className="text-text-muted text-[10px]" />
                        {emp.company_name || "N/A"}
                      </span>
                    </td>
                  )}

                  {/* EMAIL */}
                  {visibleColumns.email && (
                    <td className="px-4 py-2.5 text-text-main">
                      {emp.email ? (
                        <span className="flex items-center gap-1">
                          <FaEnvelope className="text-[10px] text-text-muted" />
                          {emp.email}
                        </span>
                      ) : (
                        <span className="text-text-muted italic">N/A</span>
                      )}
                    </td>
                  )}

                  {/* PHONE */}
                  {visibleColumns.phone && (
                    <td className="px-4 py-2.5 text-text-main">
                      {emp.phone ? (
                        <span className="flex items-center gap-1">
                          <FaPhone className="text-[10px] text-text-muted" />
                          {emp.phone}
                        </span>
                      ) : (
                        <span className="text-text-muted italic">N/A</span>
                      )}
                    </td>
                  )}

                  {/* ROLE */}
                  {visibleColumns.role && (
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded-md bg-main-bg border border-border-col text-text-main font-medium text-[11px]">
                        {emp.role_name || "Unassigned"}
                      </span>
                    </td>
                  )}

                  {/* PIN CODE */}
                  {visibleColumns.pin_code && (
                    <td className="px-4 py-2.5 font-mono">
                      {emp.pin_code ? (
                        <span className="inline-flex items-center gap-1 text-text-main font-medium">
                          <FaKey className="text-[10px] text-orange-400" />
                          {emp.pin_code}
                        </span>
                      ) : (
                        <span className="text-text-muted italic">None</span>
                      )}
                    </td>
                  )}

                  {/* STATUS */}
                  {visibleColumns.status && (
                    <td className="px-4 py-2.5">
                      {emp.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium text-[11px] border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/50">
                          <FaCheckCircle className="text-[10px]" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium text-[11px] border border-gray-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
                          <FaTimesCircle className="text-[10px]" /> Inactive
                        </span>
                      )}
                    </td>
                  )}

                  {/* ACTIONS */}
                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => navigate(`/employees/edit/${emp.id}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-orange-600 bg-orange-50 hover:bg-orange-100 text-[11px] font-semibold transition-all cursor-pointer dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/40"
                        >
                          <FaEdit className="text-xs" /> Update
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}

              {/* EMPTY STATE */}
              {paginatedEmployees.length === 0 && !loading && (
                <tr>
                  <td
                    colSpan={Object.values(visibleColumns).filter(Boolean).length}
                    className="text-center py-10 text-text-muted"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">👤</div>
                      <p className="font-semibold text-text-main text-xs">No employees found</p>
                      <p className="text-[11px]">
                        Try adjusting search terms or clearing current filters.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 4. FOOTER & PAGINATION */}
        <div className="px-4 py-2.5 border-t border-border-col flex items-center justify-between flex-wrap gap-2 bg-main-bg/30">
          <div className="flex items-center gap-1.5 text-xs text-text-muted">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 border border-border-col rounded bg-card-bg text-xs text-text-main font-medium outline-none focus:border-orange-500 cursor-pointer"
            >
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-text-muted mr-1">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-text-main disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronLeft className="text-[10px]" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-border-col bg-card-bg hover:bg-gray-100 dark:hover:bg-slate-700 text-text-main disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronRight className="text-[10px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Employee_List;