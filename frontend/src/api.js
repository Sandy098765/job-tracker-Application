import axios from "axios";

// The address of your Spring Boot backend (port 8081)
const API_URL = "http://localhost:8081/api/applications";

// GET: fetch the list. status and search are optional filters
export const getApplications = (status, search) => {
  const params = {};
  if (status) params.status = status;
  if (search) params.search = search;
  return axios.get(API_URL, { params });
};

// POST: add a new application
export const createApplication = (application) => {
  return axios.post(API_URL, application);
};

// PUT: update an application by id
export const updateApplication = (id, application) => {
  return axios.put(`${API_URL}/${id}`, application);
};

// DELETE: remove an application by id
export const deleteApplication = (id) => {
  return axios.delete(`${API_URL}/${id}`);
};

// POST: upload (or replace) the resume file of one application
export const uploadResume = (id, file) => {
  const data = new FormData();
  data.append("file", file); // "file" must match @RequestParam("file") in the backend
  return axios.post(`${API_URL}/${id}/resume`, data);
};

// The address the browser opens to download a resume
export const resumeUrl = (id) => `${API_URL}/${id}/resume`;