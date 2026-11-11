import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import AuthProvider from './auth/AuthProvider'
import { RedirectIfAuthed } from './auth/guards'
import { ROUTES } from './config/routes'
import FullPageLoader from './site/components/FullPageLoader'
import Landing from './site/pages/Landing'
import AnalyticsIdentity from './analytics/AnalyticsIdentity'

// Each page is its own chunk: visitors to the landing page don't download the studio.
const Login = lazy(() => import('./site/pages/Login'))
const Register = lazy(() => import('./site/pages/Register'))
const Studio = lazy(() => import('./site/pages/Studio'))
const NotFound = lazy(() => import('./site/pages/NotFound'))
const Privacy = lazy(() => import('./site/pages/Privacy'))

/**
 * The whole route map. To add a page: create it in src/site/pages, add its
 * path to src/config/routes.ts, and add a <Route> here (wrap it in
 * <RequireAuth> from ./auth/guards if it is for signed-in users only).
 *
 * The studio is open to everyone; only saving needs an account.
 */
export default function Root() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AnalyticsIdentity />
        <Suspense fallback={<FullPageLoader />}>
          <Routes>
            <Route path={ROUTES.home} element={<Landing />} />
            <Route
              path={ROUTES.login}
              element={
                <RedirectIfAuthed>
                  <Login />
                </RedirectIfAuthed>
              }
            />
            <Route
              path={ROUTES.register}
              element={
                <RedirectIfAuthed>
                  <Register />
                </RedirectIfAuthed>
              }
            />
            <Route path={ROUTES.studio} element={<Studio />} />
            <Route path={ROUTES.privacy} element={<Privacy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </AuthProvider>
      {/* Vercel Web Analytics: page views, no cookies. Does nothing until enabled in the Vercel dashboard. */}
      <Analytics />
    </BrowserRouter>
  )
}
