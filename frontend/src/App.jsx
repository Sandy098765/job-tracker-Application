import { useEffect, useState } from "react";
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  uploadResume,
  resumeUrl,
} from "./api";
import "./App.css";

const STATUSES = ["Applied", "Interview", "Offer", "Rejected"];

// Today's date as YYYY-MM-DD in your local time
const today = () => {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

const emptyForm = () => ({
  company: "",
  role: "",
  status: "Applied",
  appliedDate: today(),
  notes: "",
});

function App() {
  const [applications, setApplications] = useState([]); // rows shown in the table (filtered)
  const [allApplications, setAllApplications] = useState([]); // every row, for the summary counts
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm());
  const [formErrors, setFormErrors] = useState({});
  const [resumeFile, setResumeFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);

  // True when the user has chosen a status or typed something to search for
  const filtersActive = statusFilter !== "" || search.trim() !== "";

  // Fetches the table rows using whatever filters are currently set
  const loadApplications = () => {
    getApplications(statusFilter, search.trim())
      .then((response) => {
        setApplications(response.data);
        setError("");
        setLoading(false);
      })
      .catch(() => {
        setError("Could not reach the backend. Is it running on port 8081?");
        setLoading(false);
      });
  };

  // Fetches every row with no filters, only to work out the summary counts
  const loadAll = () => {
    getApplications()
      .then((response) => setAllApplications(response.data))
      .catch(() => {}); // the table already shows an error if the backend is down
  };

  // Reloads both lists. Called after every change so table and counts stay in step
  const refresh = () => {
    loadApplications();
    loadAll();
  };

  // Table rows: on page load AND every time a filter changes
  useEffect(() => {
    loadApplications();
  }, [statusFilter, search]);

  // Counts: once, on page load (after that, refresh() keeps them current)
  useEffect(() => {
    loadAll();
  }, []);

  const countFor = (status) =>
    allApplications.filter((a) => a.status === status).length;

  // Runs on every keystroke: copies the form and changes only the field being typed in
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Step 1: save the application. Step 2: if a resume was chosen, upload it
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      let created;
      try {
        created = await createApplication(form);
      } catch (err) {
        if (err.response && err.response.status === 400) {
          setFormErrors(err.response.data);
        } else {
          setFormErrors({ general: "Could not save. Is the backend running?" });
        }
        return;
      }

      let uploadMessage = "";
      if (resumeFile) {
        try {
          await uploadResume(created.data.id, resumeFile);
        } catch (err) {
          const msg = err.response?.data?.file || "unknown error";
          uploadMessage = `Application saved, but the resume was not uploaded: ${msg}`;
        }
      }

      setForm(emptyForm());
      setResumeFile(null);
      setFileInputKey((k) => k + 1); // a new key makes React reset the file picker
      setFormErrors(uploadMessage ? { general: uploadMessage } : {});
      refresh();
    } finally {
      setSubmitting(false); // runs whether it worked or not
    }
  };

  // Called when you pick a new status in a row's dropdown
  const handleStatusChange = (app, newStatus) => {
    updateApplication(app.id, { ...app, status: newStatus })
      .then(() => refresh())
      .catch(() => setError("Could not update the status. Is the backend running?"));
  };

  // Called when you choose a file with a row's Upload / Replace button
  const handleResumeUpload = (id, file) => {
    if (!file) return;
    setUploadingId(id);
    uploadResume(id, file)
      .then(() => refresh())
      .catch((err) => {
        setError(err.response?.data?.file || "Could not upload the resume.");
      })
      .finally(() => setUploadingId(null));
  };

  // Called when you click a row's Delete button
  const handleDelete = (app) => {
    if (!window.confirm(`Delete ${app.company} (${app.role})?`)) return;
    deleteApplication(app.id)
      .then(() => refresh())
      .catch(() => setError("Could not delete. Is the backend running?"));
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
  };

  return (
    <div className="container">
      <h1>Job Application Tracker</h1>

      <div className="summary">
        <div
          className={`summary-card ${statusFilter === "" ? "active" : ""}`}
          onClick={() => setStatusFilter("")}
        >
          <div className="count">{allApplications.length}</div>
          <div className="label">All</div>
        </div>
        {STATUSES.map((s) => (
          <div
            key={s}
            className={`summary-card ${statusFilter === s ? "active" : ""}`}
            onClick={() => setStatusFilter(s)}
          >
            <div className="count">{countFor(s)}</div>
            <div className="label">{s}</div>
          </div>
        ))}
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <h2>Add application</h2>

        <div className="form-row">
          <label>Company</label>
          <input
            name="company"
            value={form.company}
            onChange={handleChange}
            placeholder="e.g. Infosys"
          />
          {formErrors.company && (
            <span className="field-error">{formErrors.company}</span>
          )}
        </div>

        <div className="form-row">
          <label>Role</label>
          <input
            name="role"
            value={form.role}
            onChange={handleChange}
            placeholder="e.g. Systems Engineer"
          />
          {formErrors.role && (
            <span className="field-error">{formErrors.role}</span>
          )}
        </div>

        <div className="form-row">
          <label>Status</label>
          <select name="status" value={form.status} onChange={handleChange}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <label>Applied date</label>
          <input
            type="date"
            name="appliedDate"
            value={form.appliedDate}
            onChange={handleChange}
          />
        </div>

        <div className="form-row">
          <label>Notes</label>
          <input
            name="notes"
            value={form.notes}
            onChange={handleChange}
            placeholder="Optional"
          />
        </div>

        <div className="form-row">
          <label>Resume used (optional: PDF, DOC or DOCX)</label>
          <input
            key={fileInputKey}
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => setResumeFile(e.target.files[0] || null)}
          />
        </div>

        {formErrors.general && (
          <p className="error">{formErrors.general}</p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Adding..." : "Add"}
        </button>
      </form>

      {error && (
        <div className="error error-row">
          <span>{error}</span>
          <button type="button" className="retry-btn" onClick={refresh}>
            Retry
          </button>
        </div>
      )}

      <div className="filters">
        <input
          type="text"
          placeholder="Search by company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {filtersActive && (
          <button type="button" className="clear-btn" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      <table>
        <thead>
          <tr>
            <th>Company</th>
            <th>Role</th>
            <th>Status</th>
            <th>Applied date</th>
            <th>Notes</th>
            <th>Resume</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan="7" className="empty">Loading...</td>
            </tr>
          )}

          {!loading && !error && applications.length === 0 && (
            <tr>
              <td colSpan="7" className="empty">
                {filtersActive
                  ? "No applications match your filters"
                  : "No applications yet"}
              </td>
            </tr>
          )}

          {applications.map((app) => (
            <tr key={app.id}>
              <td>{app.company}</td>
              <td>{app.role}</td>
              <td>
                <select
                  className="status-select"
                  value={app.status}
                  onChange={(e) => handleStatusChange(app, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </td>
              <td>{app.appliedDate}</td>
              <td>{app.notes}</td>
              <td>
                {app.resumeFileName ? (
                  <a href={resumeUrl(app.id)}>{app.resumeFileName}</a>
                ) : (
                  <span className="muted">No resume</span>
                )}
                {uploadingId === app.id ? (
                  <span className="muted"> Uploading...</span>
                ) : (
                  <label className="upload-btn">
                    {app.resumeFileName ? "Replace" : "Upload"}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      hidden
                      onChange={(e) => {
                        const file = e.target.files[0];
                        e.target.value = ""; // lets you pick the same file again later
                        handleResumeUpload(app.id, file);
                      }}
                    />
                  </label>
                )}
              </td>
              <td>
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => handleDelete(app)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;