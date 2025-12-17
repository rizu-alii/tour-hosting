import { RouterProvider } from "react-router-dom"
import { router } from "@/routes"
import {
  ThemeProvider,
  AuthProvider,
  AgencyProvider,
  TourProvider,
  BookingProvider,
  UserProvider,
  ChatProvider,
} from "@/context"

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AgencyProvider>
          <TourProvider>
            <BookingProvider>
              <UserProvider>
                <ChatProvider>
                  <RouterProvider router={router} />
                </ChatProvider>
              </UserProvider>
            </BookingProvider>
          </TourProvider>
        </AgencyProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
