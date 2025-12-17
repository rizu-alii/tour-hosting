import { useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { useTour } from "@/context"
import { Link } from "react-router-dom"
import { Loader2 } from "lucide-react"

export function Search() {
  const { tours, loading } = useTour()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")

  const categories = useMemo(() => {
    const unique = new Set(tours.map((tour) => tour.category).filter(Boolean))
    return ["all", ...Array.from(unique)]
  }, [tours])

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return tours.filter((tour) => {
      if (category !== "all" && tour.category !== category) return false
      if (!normalized) return true
      return (
        tour.title?.toLowerCase().includes(normalized) ||
        tour.description?.toLowerCase().includes(normalized) ||
        tour.citiesToVisit?.join(",").toLowerCase().includes(normalized) ||
        tour.country?.toLowerCase().includes(normalized)
      )
    })
  }, [tours, query, category])

  return (
    <div className="space-y-6 mx-8 md:px-16">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Search the catalogue</h1>
        <p className="text-sm text-muted-foreground">
          Quickly find tours by title, category, destination, or description.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[2fr,1fr]">
        <Input
          placeholder="Start typing to search..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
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

      {loading ? (
        <div className="flex h-32 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading tours...
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.length === 0 ? (
            <Card className="col-span-full border-dashed">
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No results match “{query}”. Try another search term or filter.
              </CardContent>
            </Card>
          ) : (
            results.slice(0, 24).map((tour) => (
              <Card key={tour.id} className="flex flex-col overflow-hidden">
                <img
                  src={tour.coverUrl || "https://via.placeholder.com/320x180"}
                  alt={tour.title}
                  className="h-40 w-full object-cover"
                />
                <CardContent className="flex flex-1 flex-col space-y-2 p-4">
                  <h3 className="text-lg font-semibold">{tour.title}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{tour.description}</p>
                  <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
                    <span>{tour.category || "—"}</span>
                    <span>{tour.durationDays || 0} days</span>
                  </div>
                  <Link
                    to={`/tours/${tour.id}`}
                    className="mt-2 text-sm font-medium text-primary hover:underline"
                  >
                    View tour
                  </Link>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  )
}

