import { createBrowserRouter, Navigate } from "react-router-dom"
import { AppLayout } from "@/components/app-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Login } from "@/pages/login"
import { Dashboard } from "@/pages/dashboard"
import { Home } from "@/pages/home"
import { Calendar } from "@/pages/calendar"
import { Search } from "@/pages/search"
import { Settings } from "@/pages/settings"
import { AgencyProfile } from "@/pages/agency-profile"
import { Tours } from "@/pages/tours"
import { TourDetail } from "@/pages/tour-detail"
import { TourCreate } from "@/pages/tour-create"
import { TourEdit } from "@/pages/tour-edit"
import { TourRoute } from "@/pages/tour-route"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <Dashboard />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/tours",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <Tours />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/tours/new",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <TourCreate />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/tours/route",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <TourRoute />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/tours/:id/edit",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <TourEdit />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/tours/:id",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <TourDetail />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/home",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <Home />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/calendar",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <Calendar />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/search",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <Search />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <Settings />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: "/agency-profile",
    element: (
      <ProtectedRoute>
        <AppLayout>
          <AgencyProfile />
        </AppLayout>
      </ProtectedRoute>
    ),
  },
])

