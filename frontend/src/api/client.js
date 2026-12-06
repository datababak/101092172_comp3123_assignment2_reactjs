import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:3000'

// AuthProvider can register its JWT and 401 interceptors on this client.
export const apiClient = axios.create({ baseURL })
