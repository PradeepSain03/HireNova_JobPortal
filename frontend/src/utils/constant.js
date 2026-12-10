import { API_BASE_URL } from "../lib/api";

// API base URL comes from VITE_API_BASE_URL (see .env / .env.example).
// No hardcoded host/port here.
export const USER_API_END_POINT = `${API_BASE_URL}/user`;
export const JOB_API_END_POINT = `${API_BASE_URL}/job`;
export const SAVED_JOBS_API_END_POINT = `${API_BASE_URL}/saved-jobs`;
export const APPLICATION_API_END_POINT = `${API_BASE_URL}/application`;
export const COMPANY_API_END_POINT = `${API_BASE_URL}/company`;
