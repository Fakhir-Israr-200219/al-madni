import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store";
import {
  fetchAllEmployees,
  deleteEmployee,
  fetchEmployeeById,
} from "../../app/Slices/employeeSlice";
import { fetchAllRoles } from "../../app/Slices/roleSlice";
import {
  FaSearch,
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaTrash,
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
} from "react-icons/fa";

interface ColumnVisibility {
  id: boolean;
  name: boolean;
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

  // Local States
  const [perPage, setPerPage] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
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
        return JSON.parse(saved);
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
    if (roles.length === 0) {
      dispatch(fetchAllRoles());
    }
  }, [dispatch]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  // Delete Handler
  const handleDelete = useCallback(
    (id: number) => {
      if (window.confirm("Are you sure you want to delete this employee?")) {
        dispatch(deleteEmployee(id));
      }
    },
    [dispatch]
  );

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
        (emp.role_name && emp.role_name.toLowerCase().includes(query));

      const matchesRole =
        !selectedRoleId || emp.role_id === Number(selectedRoleId);

      const matchesStatus =
        !selectedStatus ||
        (selectedStatus === "active" ? emp.is_active : !emp.is_active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [employees, searchedEmployee, search, selectedRoleId, selectedStatus]);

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
  const handleExportCSV = useCallback(() => {
    if (filteredEmployees.length === 0) {
      alert("No data available to export");
      return;
    }

    const headers = ["ID", "Name", "Email", "Phone", "Role", "PIN Code", "Status"];
    const rows = filteredEmployees.map((e) => [
      e.id,
      `"${e.name.replace(/"/g, '""')}"`,
      `"${(e.email || "N/A").replace(/"/g, '""')}"`,
      `"${(e.phone || "N/A").replace(/"/g, '""')}"`,
      `"${(e.role_name || "Unassigned").replace(/"/g, '""')}"`,
      `"${e.pin_code || "N/A"}"`,
      e.is_active ? "Active" : "Inactive",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `employees_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredEmployees]);

  return (
    <div className="space-y-3 p-1 w-full mx-auto">
      {/* 1. HEADER BAR */}
      <div className="bg-white rounded-xl px-4 py-2.5 shadow-xs border border-gray-100 flex items-center justify-between gap-3 w-full">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight leading-tight">
            Employee Directory
          </h1>
          <p className="text-xs text-gray-400">
            Manage staff profiles, role allocations, POS PIN codes, and system access.
          </p>
        </div>

        <button
          onClick={() => navigate("/employee_create")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
        >
          <FaPlus className="text-[10px]" /> Add Employee
        </button>
      </div>

      {/* 2. FILTER CARD */}
      <div className="bg-white rounded-xl p-3 shadow-xs border border-gray-100 space-y-3 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
          {/* Field 1: Search Text */}
          <div className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Search:
            </label>
            <div className="relative w-full">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                placeholder="Name, Email, Phone..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-200 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <FaTimes className="text-[10px]" />
                </button>
              )}
            </div>
          </div>

          {/* Field 2: Role Filter */}
          <div className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Role:
            </label>
            <select
              value={selectedRoleId}
              onChange={(e) => {
                setSelectedRoleId(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full py-1.5 px-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 transition-all cursor-pointer"
            >
              <option value="">All Roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Field 3: Status Filter */}
          <div className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              Status:
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full py-1.5 px-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 outline-none focus:bg-white focus:border-orange-500 transition-all cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          {/* Field 4: Direct ID Search */}
          <form onSubmit={handleSearchById} className="flex items-center gap-2 w-full">
            <label className="text-[11px] font-semibold text-gray-600 whitespace-nowrap shrink-0">
              ID:
            </label>
            <div className="relative w-full">
              <FaHashtag className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="number"
                placeholder="ID..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:border-orange-500 transition-all"
              />
            </div>
          </form>
        </div>

        {/* BOTTOM ACTIONS TOOLBAR */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-gray-400 font-medium hidden sm:inline">
            Quick filter actions
          </span>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedRoleId("");
                setSelectedStatus("");
                setSearchId("");
                setSearchedEmployee(null);
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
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
                className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 transition-all text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <FaTimes className="text-[10px]" /> Clear ID Result
              </button>
            )}

            <button
              type="button"
              onClick={handleSearchById}
              className="px-4 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 active:scale-95 transition-all shrink-0 shadow-xs cursor-pointer"
            >
              Find by ID
            </button>
          </div>
        </div>
      </div>

      {/* 3. DATA GRID */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-100 overflow-hidden w-full">
        {/* TOP TOOLBAR */}
        <div className="px-4 py-2 bg-gray-50/60 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-gray-800">{paginatedEmployees.length}</strong> of{" "}
              <strong className="text-gray-800">{filteredEmployees.length}</strong> entries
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
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white hover:bg-gray-50 active:scale-95 text-xs font-semibold transition-all shadow-2xs cursor-pointer"
              title="Export to CSV"
            >
              <FaDownload className="text-[10px] text-gray-500" /> Export
            </button>

            {/* Columns Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 bg-white text-xs font-semibold hover:bg-gray-50 transition-all shadow-2xs cursor-pointer"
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
                  <div className="absolute right-0 top-8 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-2 w-44 space-y-1">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 py-0.5">
                      Toggle Columns
                    </p>
                    {Object.keys(visibleColumns).map((col) => (
                      <label
                        key={col}
                        className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-gray-50 text-xs text-gray-700 cursor-pointer capitalize font-medium"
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
              <tr className="bg-gray-50/40 border-b border-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                {visibleColumns.id && <th className="px-4 py-2.5">ID</th>}
                {visibleColumns.name && <th className="px-4 py-2.5">Employee</th>}
                {visibleColumns.email && <th className="px-4 py-2.5">Email</th>}
                {visibleColumns.phone && <th className="px-4 py-2.5">Phone</th>}
                {visibleColumns.role && <th className="px-4 py-2.5">Role</th>}
                {visibleColumns.pin_code && <th className="px-4 py-2.5">PIN Code</th>}
                {visibleColumns.status && <th className="px-4 py-2.5">Status</th>}
                {visibleColumns.actions && <th className="px-4 py-2.5 text-right">Actions</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {paginatedEmployees.map((emp) => (
                <tr
                  key={emp.id}
                  className="hover:bg-orange-50/20 transition-colors group"
                >
                  {/* ID */}
                  {visibleColumns.id && (
                    <td className="px-4 py-2.5 font-mono font-semibold text-gray-500">
                      #{emp.id}
                    </td>
                  )}

                  {/* NAME */}
                  {visibleColumns.name && (
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-gray-900 text-xs flex items-center gap-1.5">
                        <FaUserTie className="text-orange-500 text-xs" />
                        {emp.name}
                      </div>
                    </td>
                  )}

                  {/* EMAIL */}
                  {visibleColumns.email && (
                    <td className="px-4 py-2.5 text-gray-600">
                      {emp.email ? (
                        <span className="flex items-center gap-1">
                          <FaEnvelope className="text-[10px] text-gray-400" />
                          {emp.email}
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">N/A</span>
                      )}
                    </td>
                  )}

                  {/* PHONE */}
                  {visibleColumns.phone && (
                    <td className="px-4 py-2.5 text-gray-600">
                      {emp.phone ? (
                        <span className="flex items-center gap-1">
                          <FaPhone className="text-[10px] text-gray-400" />
                          {emp.phone}
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">N/A</span>
                      )}
                    </td>
                  )}

                  {/* ROLE */}
                  {visibleColumns.role && (
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-medium text-[11px] border border-gray-200">
                        {emp.role_name || "Unassigned"}
                      </span>
                    </td>
                  )}

                  {/* PIN CODE */}
                  {visibleColumns.pin_code && (
                    <td className="px-4 py-2.5 font-mono">
                      {emp.pin_code ? (
                        <span className="inline-flex items-center gap-1 text-gray-700 font-medium">
                          <FaKey className="text-[10px] text-orange-400" />
                          {emp.pin_code}
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">None</span>
                      )}
                    </td>
                  )}

                  {/* STATUS */}
                  {visibleColumns.status && (
                    <td className="px-4 py-2.5">
                      {emp.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium text-[11px] border border-emerald-200">
                          <FaCheckCircle className="text-[10px]" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium text-[11px] border border-gray-200">
                          <FaTimesCircle className="text-[10px]" /> Inactive
                        </span>
                      )}
                    </td>
                  )}

                  {/* ACTIONS */}
                  {visibleColumns.actions && (
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/employee_create/${emp.id}`)}
                          className="p-1.5 rounded text-gray-500 hover:text-orange-600 hover:bg-orange-50 transition-all cursor-pointer"
                          title="Edit Employee"
                        >
                          <FaEdit className="text-xs" />
                        </button>
                        <button
                          onClick={() => handleDelete(emp.id)}
                          className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                          title="Delete Employee"
                        >
                          <FaTrash className="text-xs" />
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
                    className="text-center py-10 text-gray-400"
                  >
                    <div className="max-w-xs mx-auto space-y-1">
                      <div className="text-2xl">👤</div>
                      <p className="font-semibold text-gray-700 text-xs">No employees found</p>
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
        <div className="px-4 py-2.5 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2 bg-gray-50/30">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span>Rows per page:</span>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-2 py-1 border border-gray-200 rounded bg-white text-xs text-gray-700 font-medium outline-none focus:border-orange-500 cursor-pointer"
            >
              {[10, 20, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-gray-500 mr-1">
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <FaChevronLeft className="text-[10px]" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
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