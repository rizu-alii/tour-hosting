import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import { useTour } from "@/context"
import { Loader2 } from "lucide-react"

function TourHighlight({ tour }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col md:flex-row">
        <img
          src={tour.coverUrl || "https://via.placeholder.com/320x180"}
          alt={tour.title}
          className="h-44 w-full object-cover md:h-full md:w-48"
        />
        <CardContent className="flex flex-1 flex-col justify-between p-4">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">{tour.title}</h3>
            <p className="line-clamp-2 text-sm text-muted-foreground">{tour.description}</p>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>{tour.category}</span>
            <span>{tour.durationDays || 0} days</span>
          </div>
        </CardContent>
      </div>
      <CardFooter className="flex justify-end gap-2 p-4 pt-0">
        <Button variant="ghost" size="sm" asChild>
          <Link to={`/tours/${tour.id}`}>View details</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

function TourList({ title, description, tours }) {
  if (!tours || tours.length === 0) {
    return null
  }
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {tours.slice(0, 4).map((tour) => (
          <TourHighlight key={tour.id} tour={tour} />
        ))}
      </div>
    </section>
  )
}

export function Home() {
  const { popularTours, recommendedTours, loading } = useTour()

  return (
    <div className="space-y-8 mx-8 md:px-16">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Welcome back</h1>
          <p className="text-sm text-muted-foreground">
            Review performance at a glance, and jump into the areas that need your attention.
          </p>
        </div>
        <Button asChild>
          <Link to="/tours/new">Create new tour</Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex h-32 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading insights...
        </div>
      ) : null}

      <TourList
        title="Popular Tours"
        description="Your most liked tours in real-time."
        tours={popularTours}
      />

      <TourList
        title="Recommended Tours"
        description="Experiences your travellers rate the highest."
        tours={recommendedTours}
      />
    </div>
  )
}

