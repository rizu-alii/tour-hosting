import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2 } from "lucide-react"
import { useTour, useAuth } from "@/context"
import { db } from "@/config/firebase"
import { collectionGroup, onSnapshot } from "firebase/firestore"
import { usersRef, timestampToDate, userProfileFromFirestore } from "@/context/firestore-converters"

function formatDateRange(start, end) {
  if (!start || !end) return "—"
  const startDate = new Date(start)
  const endDate = new Date(end)
  const sameDay = startDate.toDateString() === endDate.toDateString()
  if (sameDay) {
    return startDate.toLocaleDateString()
  }
  return `${startDate.toLocaleDateString()} → ${endDate.toLocaleDateString()}`
}

function BookingList({ title, bookings, toursById, usersById }) {
  if (!bookings || bookings.length === 0) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {bookings.map((booking) => {
          const tour = toursById.get(booking.tourId)
          const user = usersById.get(booking.userId)
          const paymentAmount = tour?.pricePKR ? `PKR ${tour.pricePKR.toLocaleString()}` : "—"
          
          return (
            <div
              key={booking.id}
              className="flex flex-col gap-2 rounded-md border border-border/60 bg-card px-4 py-3 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-base">{tour?.title ?? "Tour removed"}</span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDateRange(booking.startDate, booking.endDate)}
                </span>
              </div>
              <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">Traveller:</span>
                  <span>{user?.name ?? "Unknown"}</span>
                </div>
                {user?.email && (
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">Email:</span>
                    <span>{user.email}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">Payment:</span>
                  <span>{paymentAmount}</span>
                  {booking.paymentMethodLast4 && (
                    <span className="text-muted-foreground">• **** {booking.paymentMethodLast4}</span>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

export function Calendar() {
  const { tours } = useTour()
  const { currentUser } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [users, setUsers] = useState(new Map())

  // Create a set of tour IDs for the current admin's agency
  const agencyTourIds = useMemo(() => {
    return new Set(tours.map(tour => tour.id))
  }, [tours])

  useEffect(() => {
    const unsubscribeUsers = onSnapshot(
      usersRef,
      (snapshot) => {
        const map = new Map()
        snapshot.forEach((doc) => {
          const userData = userProfileFromFirestore(doc)
          map.set(doc.id, userData)
        })
        setUsers(map)
      },
      (err) => {
        setError(err.message)
      }
    )

    return () => unsubscribeUsers()
  }, [])

  useEffect(() => {
    if (!currentUser) {
      setBookings([])
      setLoading(false)
      return
    }

    const bookingsQuery = collectionGroup(db, "bookings")
    const unsubscribe = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((doc) => {
            const data = doc.data()
            // Extract user ID from the document path: users/{userId}/bookings/{bookingId}
            const pathParts = doc.ref.path.split('/')
            const parentUserId = pathParts[1] || "unknown"
            
            return {
              id: doc.id,
              tourId: data.tourId || "",
              userId: parentUserId,
              status: data.status || "upcoming",
              startDate: timestampToDate(data.startDate),
              endDate: timestampToDate(data.endDate),
              paymentMethodLast4: data.paymentMethodLast4 || "",
              progress: data.progress || 0,
              completedStops: data.completedStops || [],
            }
          })
          // Filter bookings to only include those for agency's tours
          .filter((booking) => agencyTourIds.has(booking.tourId))
        
        setBookings(list)
        setLoading(false)
        setError(null)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [currentUser, agencyTourIds])

  const toursById = useMemo(() => {
    const map = new Map()
    tours.forEach((tour) => map.set(tour.id, tour))
    return map
  }, [tours])

  const segmented = useMemo(() => {
    const now = new Date()
    const upcoming = []
    const active = []
    const completed = []

    bookings.forEach((booking) => {
      if (!booking.startDate || !booking.endDate) {
        upcoming.push(booking)
        return
      }
      const start = new Date(booking.startDate)
      const end = new Date(booking.endDate)
      if (end < now) {
        completed.push(booking)
      } else if (start > now) {
        upcoming.push(booking)
      } else {
        active.push(booking)
      }
    })

    const sortByStart = (a, b) => {
      const aDate = a.startDate ? new Date(a.startDate).getTime() : Number.MAX_VALUE
      const bDate = b.startDate ? new Date(b.startDate).getTime() : Number.MAX_VALUE
      return aDate - bDate
    }

    return {
      upcoming: upcoming.sort(sortByStart),
      active: active.sort(sortByStart),
      completed: completed.sort(sortByStart),
    }
  }, [bookings])

  return (
    <div className="space-y-6 mx-8 md:px-16">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Booking Calendar</h1>
        <p className="text-sm text-muted-foreground">
          Monitor upcoming, in-progress, and historical tours across your travellers. All data
          updates in real-time as bookings are created or updated.
        </p>
      </div>

      {loading ? (
        <div className="flex h-32 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading bookings...
        </div>
      ) : null}
      {error ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <BookingList
        title="Active tours"
        bookings={segmented.active}
        toursById={toursById}
        usersById={users}
      />
      <BookingList
        title="Upcoming tours"
        bookings={segmented.upcoming}
        toursById={toursById}
        usersById={users}
      />
      <BookingList
        title="Completed tours"
        bookings={segmented.completed}
        toursById={toursById}
        usersById={users}
      />
    </div>
  )
}

