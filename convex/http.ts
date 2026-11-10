import { httpRouter } from 'convex/server'
import { auth } from './auth'

const http = httpRouter()

// Auth endpoints (token refresh, OAuth callbacks if you add providers later).
auth.addHttpRoutes(http)

export default http
