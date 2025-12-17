import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useTour, useAuth } from "@/context"
import { db } from "@/config/firebase"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { collectionGroup, onSnapshot } from "firebase/firestore"
import { Loader2 } from "lucide-react"

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function Dashboard() {
  const { tours, loading: toursLoading } = useTour()
  const { currentUser } = useAuth()
  const [bookings, setBookings] = useState([])
  const [bookingLoading, setBookingLoading] = useState(true)
  const [bookingError, setBookingError] = useState(null)

  // Create a set of tour IDs for fast lookup
  const agencyTourIds = useMemo(() => {
    return new Set(tours.map(tour => tour.id))
  }, [tours])

  useEffect(() => {
    if (!currentUser) {
      setBookings([])
      setBookingLoading(false)
      return
    }

    const bookingsQuery = collectionGroup(db, "bookings")
    const unsubscribe = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((doc) => {
            const data = doc.data()
            const toDate = (value) => {
              if (!value) return null
              if (typeof value.toDate === "function") return value.toDate()
              return new Date(value)
            }
            return {
              id: doc.id,
              tourId: data.tourId || "",
              status: data.status || "upcoming",
              startDate: toDate(data.startDate),
              endDate: toDate(data.endDate),
            }
          })
          // Filter bookings to only include those for agency's tours
          .filter((booking) => agencyTourIds.has(booking.tourId))
        setBookings(list)
        setBookingLoading(false)
        setBookingError(null)
      },
      (err) => {
        setBookingError(err.message)
        setBookingLoading(false)
      }
    )

    return () => unsubscribe()
  }, [currentUser, agencyTourIds])

  const priceLookup = useMemo(() => {
    const map = new Map()
    tours.forEach((tour) => {
      map.set(tour.id, Number(tour.pricePKR) || 0)
    })
    return map
  }, [tours])

  const activeTours = useMemo(() => {
    const now = new Date()
    return tours.filter((tour) => {
      const start = tour.startDate ? new Date(tour.startDate) : null
      const end = tour.endDate ? new Date(tour.endDate) : null
      if (!start || !end) return false
      return start <= now && end >= now
    }).length
  }, [tours])

  const averageRating = useMemo(() => {
    const totals = tours.reduce(
      (acc, tour) => {
        acc.score += (tour.ratingAvg || 0) * (tour.ratingCount || 0)
        acc.count += tour.ratingCount || 0
        return acc
      },
      { score: 0, count: 0 }
    )
    if (totals.count === 0) {
      return 0
    }
    return (totals.score / totals.count).toFixed(2)
  }, [tours])

  const monthlyBookings = useMemo(() => {
    const counts = new Map()
    bookings.forEach((booking) => {
      if (!booking.startDate) return
      const monthIndex = booking.startDate.getMonth()
      const year = booking.startDate.getFullYear()
      const key = `${year}-${monthIndex}`
      counts.set(key, (counts.get(key) || 0) + 1)
    })

    return Array.from(counts.entries())
      .sort((a, b) => {
        const [yearA, monthA] = a[0].split("-").map(Number)
        const [yearB, monthB] = b[0].split("-").map(Number)
        if (yearA !== yearB) return yearA - yearB
        return monthA - monthB
      })
      .map(([key, value]) => {
        const [year, month] = key.split("-").map(Number)
        return { month: `${MONTH_LABELS[month]} ${year}`, bookings: value }
      })
      .slice(-12)
  }, [bookings])

  const categoryDistribution = useMemo(() => {
    if (tours.length === 0) return []
    const counts = new Map()
    tours.forEach((tour) => {
      if (!tour.category) return
      counts.set(tour.category, (counts.get(tour.category) || 0) + 1)
    })
    return Array.from(counts.entries()).map(([name, count]) => ({
      name,
      value: Math.round((count / tours.length) * 100),
    }))
  }, [tours])

  const monthlyRevenue = useMemo(() => {
    const buckets = new Map()
    bookings.forEach((booking) => {
      if (!booking.startDate) return
      const price = priceLookup.get(booking.tourId) || 0
      if (!price) return
      const monthIndex = booking.startDate.getMonth()
      const year = booking.startDate.getFullYear()
      const key = `${year}-${monthIndex}`
      buckets.set(key, (buckets.get(key) || 0) + price)
    })

    return Array.from(buckets.entries())
      .sort((a, b) => {
        const [yearA, monthA] = a[0].split("-").map(Number)
        const [yearB, monthB] = b[0].split("-").map(Number)
        if (yearA !== yearB) return yearA - yearB
        return monthA - monthB
      })
      .map(([key, value]) => {
        const [year, month] = key.split("-").map(Number)
        return { month: `${MONTH_LABELS[month]} ${year}`, value: value }
      })
      .slice(-12)
  }, [bookings, priceLookup])

  const kpis = useMemo(
    () => [
      { label: "Total Tours", value: tours.length || 0 },
      { label: "Active Tours", value: activeTours || 0 },
      { label: "Total Bookings", value: bookings.length || 0 },
      { label: "Average Rating", value: Number(averageRating) || 0 },
    ],
    [tours.length, activeTours, bookings.length, averageRating]
  )

  const isLoading = toursLoading || bookingLoading

  return (
    <div className="space-y-6 mx-8 md:px-16">
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Admin Dashboard Overview</h1>
      {isLoading ? (
        <div className="flex h-40 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading analytics...
        </div>
      ) : null}
      {bookingError ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {bookingError}
        </div>
      ) : null}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="border-muted">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {kpi.label === "Average Rating" ? kpi.value : kpi.value.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Bookings Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Bookings Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyBookings} barCategoryGap={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis hide />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                />
                {/* Tailwind blue-600 as HSL */}
                <Bar dataKey="bookings" radius={[6, 6, 0, 0]} fill="hsl(217.2 91.2% 59.8%)" opacity={0.25} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Popular Tour Categories */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Popular Tour Categories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {categoryDistribution.map((c) => (
              <div key={c.name}>
                <div className="mb-1 text-sm text-muted-foreground">{c.name}</div>
                <div className="h-3 w-full rounded-md bg-muted">
                  <div
                    className="h-3 rounded-md bg-primary"
                    style={{ width: `${c.value}%`, opacity: 0.8 }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Revenue Growth */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenue Growth</CardTitle>
        </CardHeader>
        <CardContent className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyRevenue} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(217.2 91.2% 59.8%)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="hsl(217.2 91.2% 59.8%)" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip
                contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                cursor={{ stroke: "hsl(var(--primary))", strokeOpacity: 0.2 }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="hsl(217.2 91.2% 59.8%)"
                strokeWidth={3}
                fill="url(#revGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}

