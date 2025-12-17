import { useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Map, Loader2, Edit, Trash2 } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { useTour } from "@/context"

function formatPricePKR(value) {
  if (!value && value !== 0) return "-"
  return Number(value).toLocaleString("en-PK")
}

function getTourStatus(tour) {
  const now = new Date()
  const start = tour.startDate ? new Date(tour.startDate) : null
  const end = tour.endDate ? new Date(tour.endDate) : null

  if (!start || !end) return "Draft"
  if (end < now) return "Completed"
  if (start > now) return "Upcoming"
  return "Active"
}

function StatusBadge({ status }) {
  const colors = {
    Active: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    Upcoming: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    Completed: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
    Draft: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  }
  return (
    <span
      className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-medium ${colors[status] ?? colors.Draft}`}
    >
      {status}
    </span>
  )
}

export function Tours() {
  const { tours, loading, error, deleteTour } = useTour()
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("all")
  const [deletingId, setDeletingId] = useState(null)

  const categories = useMemo(() => {
    const unique = new Set(tours.map((tour) => tour.category).filter(Boolean))
    return ["all", ...Array.from(unique)]
  }, [tours])

  const filteredTours = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return tours
      .filter((tour) => {
        if (category !== "all" && tour.category !== category) return false
        if (!normalizedSearch) return true
        return (
          tour.title?.toLowerCase().includes(normalizedSearch) ||
          tour.country?.toLowerCase().includes(normalizedSearch) ||
          tour.citiesToVisit?.join(",")?.toLowerCase().includes(normalizedSearch)
        )
      })
      .sort((a, b) => {
        const aDate = a.startDate ? new Date(a.startDate).getTime() : 0
        const bDate = b.startDate ? new Date(b.startDate).getTime() : 0
        return bDate - aDate
      })
  }, [tours, search, category])

  const handleEdit = (e, tourId) => {
    e.stopPropagation()
    navigate(`/tours/${tourId}/edit`)
  }

  const handleDelete = async (e, tourId) => {
    e.stopPropagation()
    
    if (!confirm("Are you sure you want to delete this tour? This action cannot be undone.")) {
      return
    }

    try {
      setDeletingId(tourId)
      await deleteTour(tourId)
      alert("Tour deleted successfully!")
    } catch (err) {
      alert(`Failed to delete tour: ${err.message}`)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6 mx-8 md:px-16">
      {/* Page header */}
      <div className="flex items-center gap-2 text-muted-foreground">
        <div className="inline-flex items-center gap-2 rounded-md bg-muted px-3 py-1.5">
          <Map className="h-4 w-4" />
          <span className="text-sm font-medium">Tours</span>
        </div>
      </div>

      {/* Title with actions aligned horizontally */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Manage Tours</h1>
        <div className="flex items-center gap-2">
          <Button className="ml-0 md:ml-2" onClick={() => window.location.assign("/tours/new")}>+ Add Tour</Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 gap-2">
            <input
              className="flex-1 h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              placeholder="Search tours by title, city or country..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "all" ? "All categories" : cat}
                </option>
              ))}
            </select>
          </div>
          <div className="text-sm text-muted-foreground">
            {filteredTours.length} of {tours.length} tours
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {/* Scroll container */}
          <div className="max-h-[520px] overflow-y-auto">
            {loading ? (
              <div className="flex h-48 items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading tours...
              </div>
            ) : error ? (
              <div className="p-6 text-sm text-destructive">{error}</div>
            ) : filteredTours.length === 0 ? (
              <div className="p-6 text-sm text-muted-foreground">
                No tours match the current filters. Try adjusting your search terms.
              </div>
            ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card border-b z-10">
                <tr className="text-left">
                  <th className="px-4 py-3 font-medium text-muted-foreground">Thumbnail</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Tour Name</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Category</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Price (PKR)</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Duration</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Start/End Date</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTours.map((tour) => {
                  const status = getTourStatus(tour)
                  const start = tour.startDate
                    ? new Date(tour.startDate).toLocaleDateString()
                    : "—"
                  const end = tour.endDate
                    ? new Date(tour.endDate).toLocaleDateString()
                    : "—"
                  return (
                  <tr
                    key={tour.id}
                    className="border-t border-border hover:bg-muted/40 cursor-pointer transition-colors"
                    onClick={() => window.location.assign(`/tours/${tour.id}`)}
                  >
                    <td className="px-4 py-3">
                      <Link to={`/tours/${tour.id}`} onClick={(e) => e.stopPropagation()}>
                        <img
                          src={tour.coverUrl || "https://via.placeholder.com/80"}
                          alt={tour.title}
                          className="h-10 w-10 rounded-md object-cover"
                        />
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-[180px]">
                        <Link to={`/tours/${tour.id}`} className="font-medium hover:underline">
                          {tour.title}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-blue-600 dark:text-blue-400">
                        {tour.category || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-blue-600 dark:text-blue-400 font-medium">
                      {formatPricePKR(tour.pricePKR)}
                    </td>
                    <td className="px-4 py-3">{tour.durationDays || 0} Days</td>
                    <td className="px-4 py-3">
                      <div className="text-blue-600 dark:text-blue-400">
                        {start} /
                      </div>
                      <div className="text-blue-600 dark:text-blue-400">
                        {end}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => handleEdit(e, tour.id)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => handleDelete(e, tour.id)}
                          disabled={deletingId === tour.id}
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        >
                          {deletingId === tour.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


