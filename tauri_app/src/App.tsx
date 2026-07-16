import { useState, FormEvent, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "./app/store"; // Apne store ka path set karein
import {
  fetchCompanies,
  registerCompany,
  updateCompany,
  searchCompanyById,
  deleteCompany,
  clearSearchedCompany,
  setStatus,
  CompanyModel
} from "./app/Slices/companySlice";
import "./App.css";

function App() {
  const dispatch = useDispatch<AppDispatch>();

  // Redux States
  const { companies, searchedCompany, statusMsg, statusColor, loading } = useSelector(
    (state: RootState) => state.company
  );

  // Local Form UI States
  const [name, setName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchId, setSearchId] = useState<string>("");

  useEffect(() => {
    dispatch(fetchCompanies());
  }, [dispatch]);

  // Submit (Create / Update)
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const phoneVal = phone.trim() === "" ? null : phone;

    if (editingId !== null) {
      dispatch(updateCompany({ id: editingId, name, phone: phoneVal }));
      resetForm();
    } else {
      dispatch(registerCompany({ name, phone: phoneVal }));
      resetForm();
    }
  };

  // Search
  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!searchId) return;
    dispatch(searchCompanyById(parseInt(searchId)));
  };

  // Delete
  const handleDelete = (id: number) => {
    if (!confirm("Are you sure you want to delete this company?")) return;
    dispatch(deleteCompany(id));
    if (editingId === id) resetForm();
  };

  // UI Helpers
  const startEdit = (company: CompanyModel) => {
    setEditingId(company.id);
    setName(company.name);
    setPhone(company.phone || "");
    dispatch(setStatus({ msg: `Editing Company ID: ${company.id}`, color: "orange" }));
  };

  const resetForm = () => {
    setName("");
    setPhone("");
    setEditingId(null);
  };

  return (
    <main className="container" style={{ padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Tauri + Redux Toolkit (Companies Manager)</h1>

      {/* --- Create / Update Form --- */}
      <div style={{ border: "1px solid #ccc", padding: "15px", borderRadius: "8px", marginBottom: "20px" }}>
        <h2>{editingId !== null ? `Edit Company (ID: ${editingId})` : "Register New Company"}</h2>
        
        <form onSubmit={handleSubmit} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Enter Company Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
          />
          <input
            type="text"
            placeholder="Enter Phone (Optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
          />
          <button type="submit" style={{ padding: "8px 15px", backgroundColor: editingId !== null ? "orange" : "blue", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
            {editingId !== null ? "Update Company" : "Save Company"}
          </button>

          {editingId !== null && (
            <button type="button" onClick={resetForm} style={{ padding: "8px 15px", backgroundColor: "gray", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
              Cancel
            </button>
          )}
        </form>

        <p style={{ color: statusColor, fontWeight: "bold", marginTop: "10px" }}>{statusMsg}</p>
      </div>

      {/* --- Search By ID --- */}
      <div style={{ border: "1px solid #ccc", padding: "15px", borderRadius: "8px", marginBottom: "20px" }}>
        <h2>Search Company By ID</h2>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "10px" }}>
          <input
            type="number"
            placeholder="Enter Company ID"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            required
            style={{ padding: "8px", borderRadius: "4px", border: "1px solid #ccc" }}
          />
          <button type="submit" style={{ padding: "8px 15px", backgroundColor: "purple", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
            Search
          </button>
          {searchedCompany && (
            <button type="button" onClick={() => { dispatch(clearSearchedCompany()); setSearchId(""); }} style={{ padding: "8px 15px", backgroundColor: "gray", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
              Clear Search
            </button>
          )}
        </form>

        {searchedCompany && (
          <div style={{ marginTop: "10px", padding: "10px", backgroundColor: "#eef", borderRadius: "4px" }}>
            <strong>Found:</strong> ID: {searchedCompany.id} | Name: {searchedCompany.name} | Phone: {searchedCompany.phone || "N/A"}
          </div>
        )}
      </div>

      {/* --- Table --- */}
      <div>
        <h2>Registered Companies ({companies.length}) {loading && <span style={{fontSize: "14px", color: "gray"}}>Loading...</span>}</h2>
        {companies.length === 0 && !loading ? (
          <p style={{ color: "gray" }}>No companies registered yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "10px" }}>
            <thead>
              <tr style={{ backgroundColor: "#f2f2f2" }}>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "left" }}>ID</th>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "left" }}>Company Name</th>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "left" }}>Phone Number</th>
                <th style={{ padding: "10px", border: "1px solid #ddd", textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id} style={{ borderBottom: "1px solid #ddd" }}>
                  <td style={{ padding: "10px", border: "1px solid #ddd" }}>{company.id}</td>
                  <td style={{ padding: "10px", border: "1px solid #ddd" }}>{company.name}</td>
                  <td style={{ padding: "10px", border: "1px solid #ddd" }}>
                    {company.phone ? company.phone : <em style={{ color: "gray" }}>Not Provided</em>}
                  </td>
                  <td style={{ padding: "10px", border: "1px solid #ddd", textAlign: "center" }}>
                    <button onClick={() => startEdit(company)} style={{ marginRight: "10px", padding: "5px 10px", backgroundColor: "orange", color: "white", border: "none", borderRadius: "3px", cursor: "pointer" }}>
                      Edit
                    </button>
                    <button onClick={() => handleDelete(company.id)} style={{ padding: "5px 10px", backgroundColor: "red", color: "white", border: "none", borderRadius: "3px", cursor: "pointer" }}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}

export default App;