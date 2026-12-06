import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:3000'
const publicPaths = ['/api/v1/user/login', '/api/v1/user/signup', '/health']

export const apiClient = axios.create({ baseURL })

export function registerAuthInterceptors({ getSession, logout }) {
  const apiOrigin = new URL(baseURL, window.location.origin).origin
  const requestSessions = new WeakMap()
  let active = true

  const requestInterceptor = apiClient.interceptors.request.use((config) => {
    if (!active || config.requiresAuth !== true) return config

    const url = new URL(apiClient.getUri(config), window.location.origin)
    const path = url.pathname.replace(/\/+$/, '').toLowerCase()
    if (url.origin !== apiOrigin || publicPaths.some((publicPath) => path.endsWith(publicPath))) return config

    const session = getSession()
    if (session) {
      config.headers.set('Authorization', `Bearer ${session.token}`)
      requestSessions.set(config, session)
    }
    return config
  })

  function handleUnauthorized(response) {
    if (!active || response?.status !== 401 || response.config.signal?.aborted) return

    // Session identity also distinguishes successive logins that return the same JWT.
    const requestSession = requestSessions.get(response.config)
    if (requestSession && requestSession === getSession()) logout()
  }

  const responseInterceptor = apiClient.interceptors.response.use(
    (response) => {
      handleUnauthorized(response)
      return response
    },
    (error) => {
      handleUnauthorized(error.response)
      return Promise.reject(error)
    },
  )

  return () => {
    active = false
    apiClient.interceptors.request.eject(requestInterceptor)
    apiClient.interceptors.response.eject(responseInterceptor)
  }
}
