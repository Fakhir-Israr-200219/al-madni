import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../app/store"; // Apne store path adjust karein agar zaroorat ho
import {
  fetchCompanies,
  deleteCompany,
  searchCompanyById,
  clearSearchedCompany
} from "../../app/Slices/companySlice";
import {
  FaSearch,
  FaFilter,
  FaColumns,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaTrash
} from "react-icons/fa";

const Company_List = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  // Redux State
  const { companies, searchedCompany, loading } = useSelector(
    (state: RootState) => state.company
  );

  // Local States
  const [perPage, setPerPage] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchId, setSearchId] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showColumns, setShowColumns] = useState(false);

  useEffect(() => {
    dispatch(fetchCompanies());
  }, [dispatch]);

  // Handle Delete
  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this company?")) {
      dispatch(deleteCompany(id));
    }
  };

  // Handle Search by ID
  const handleSearchById = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId) return;
    dispatch(searchCompanyById(parseInt(searchId)));
  };

  // Filtered List (Client-side Search on Name or Phone)
  const displayCompanies = searchedCompany
    ? [searchedCompany]
    : companies.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          (c.phone && c.phone.includes(search))
      );

  const thClass =
    "px-4 py-3 text-left text-xs font-semibold text-white uppercase tracking-wide whitespace-nowrap";
  const tdClass = "px-4 py-3 text-xs text-gray-600 whitespace-nowrap";

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      {/* HEADER */}
      <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">
            Company Directory
          </h2>
          <p className="text-sm text-gray-400 mt-0.5">
            Manage your registered companies and contact details
          </p>
        </div>
        <button
          onClick={() => navigate("/app_create")}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition-all"
          style={{ background: "linear-gradient(to right, #f97316, #ea580c)" }}
        >
          + Add New Company
        </button>
      </div>

      {/* TOOLBAR */}
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* General Search */}
          <div className="flex items-center border border-gray-200 rounded-xl px-4 py-2 bg-gray-50 focus-within:border-teal-400 transition-all">
            <input
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-sm text-gray-700 outline-none w-64 placeholder-gray-400"
            />
            <FaSearch className="text-gray-400 text-sm ml-2" />
          </div>

          {/* Direct Search by ID */}
          <form
            onSubmit={handleSearchById}
            className="flex items-center gap-2"
          >
            <input
              type="number"
              placeholder="ID Search..."
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="w-28 px-3 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-teal-400 bg-gray-50"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-medium hover:bg-gray-50"
            >
              Search ID
            </button>
            {searchedCompany && (
              <button
                type="button"
                onClick={() => {
                  dispatch(clearSearchedCompany());
                  setSearchId("");
                }}
                className="px-3 py-2 rounded-xl bg-gray-100 text-xs text-gray-600 hover:bg-gray-200"
              >
                Clear
              </button>
            )}
          </form>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
              showFilters
                ? "border-teal-400 text-teal-600 bg-teal-50"
                : "border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            <FaFilter className="text-xs" /> Filters
          </button>
          <div className="relative">
            <button
              onClick={() => setShowColumns(!showColumns)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50"
            >
              <FaColumns className="text-xs" /> Columns{" "}
              <FaChevronDown className="text-xs opacity-50" />
            </button>
            {showColumns && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowColumns(false)}
                />
                <div className="absolute right-0 top-10 z-20 bg-white rounded-xl shadow-lg border border-gray-100 p-3 w-48 space-y-2">
                  {["ID", "Company Name", "Phone Number", "Actions"].map(
                    (col) => (
                      <label
                        key={col}
                        className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          defaultChecked
                          className="accent-teal-500"
                        />{" "}
                        {col}
                      </label>
                    )
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* PAGINATION BAR */}
      <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
        <span className="text-xs text-gray-400">
          <span className="font-semibold text-gray-700">
            {displayCompanies.length}
          </span>{" "}
          records found {loading && "(Loading...)"}
        </span>
        <div className="flex items-center gap-2">
          <select
            value={perPage}
            onChange={(e) => setPerPage(Number(e.target.value))}
            className="px-2 py-1.5 border border-gray-200 rounded-xl text-xs text-gray-600 outline-none bg-gray-50"
          >
            {[20, 30, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <span className="text-xs text-gray-400">per page</span>
          <button
            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-gray-400"
            disabled={currentPage === 1}
          >
            <FaChevronLeft className="text-xs" />
          </button>
          <span className="text-xs font-medium text-gray-700">
            {currentPage} of 1
          </span>
          <button className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-gray-400">
            <FaChevronRight className="text-xs" />
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse min-w-[700px]">
          <thead>
            <tr
              style={{
                background: "linear-gradient(to right, #38bdf8, #3b82f6)"
              }}
            >
              <th className={thClass}>ID</th>
              <th className={thClass}>Company Name</th>
              <th className={thClass}>Phone Number</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayCompanies.map((company) => (
              <tr
                key={company.id}
                className="border-b border-gray-200 hover:bg-blue-50/30 transition-all"
              >
                <td className={`${tdClass} font-medium text-gray-700`}>
                  #{company.id}
                </td>
                <td className={`${tdClass} font-semibold text-gray-800`}>
                  {company.name}
                </td>
                <td className={tdClass}>
                  {company.phone || (
                    <em className="text-gray-400">Not Provided</em>
                  )}
                </td>
                <td className={`${tdClass} text-right space-x-3`}>
                  <button
                    onClick={() => navigate(`/app_create/${company.id}`)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(company.id)}
                    className="text-xs font-semibold text-red-500 hover:text-red-700 transition-colors"
                  >
                    <FaTrash className="inline mb-0.5" />
                  </button>
                </td>
              </tr>
            ))}

            {displayCompanies.length === 0 && !loading && (
              <tr>
                <td colSpan={4} className="text-center py-12 text-gray-500">
                  No companies found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Company_List;