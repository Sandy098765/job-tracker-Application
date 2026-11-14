import { useEffect, useState } from "react";
import { getApplications } from "./api";
import "./App.css";

function App() {
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadApplications = () => {
    getApplications()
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

  useEffect(() => {
    loadApplications();
  }, []);

  return (
    <div className="container">
      <h1>Job Application Tracker</h1>

      {error && <p className="error">{error}</p>}

      <table>
        <thead>
          <tr>
            <th>Company</th>
            <th>Role</th>
            <th>Status</th>
            <th>Applied date</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan="5" className="empty">Loading...</td>
            </tr>
          )}

          {!loading && !error && applications.length === 0 && (
            <tr>
              <td colSpan="5" className="empty">No applications yet</td>
            </tr>
          )}

          {applications.map((app) => (
            <tr key={app.id}>
              <td>{app.company}</td>
              <td>{app.role}</td>
              <td>{app.status}</td>
              <td>{app.appliedDate}</td>
              <td>{app.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;