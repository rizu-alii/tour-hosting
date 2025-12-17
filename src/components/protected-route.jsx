import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "@/context"
import { Loader2 } from "lucide-react"

export function ProtectedRoute({ children }) {
  const { currentUser, isAdmin, loading } = useAuth()
  const location = useLocation()

  // Show loading state while checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Redirect to login if not authenticated or not admin
  if (!currentUser || !isAdmin) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Render protected content if authenticated and is admin
  return children
}

