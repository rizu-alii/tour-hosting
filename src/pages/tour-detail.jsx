import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTour } from "@/context";
import { useAuth } from "@/context";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Share2, Star, ThumbsUp, MessageCircle } from "lucide-react";

export function TourDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    getTourById,
    getStops,
    getReviews,
    addReview,
    addReviewComment,
    toggleReviewLike,
    loading: tourLoading,
  } = useTour();
  const { currentUser } = useAuth();

  const [tour, setTour] = useState(null);
  const [stops, setStops] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);

  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [commentDrafts, setCommentDrafts] = useState({});
  const [expandedComments, setExpandedComments] = useState({});

  // Load tour data
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    let unsubscribeReviews = null;
    
    const loadTourData = async () => {
      try {
        if (!isMounted) return;
        setLoading(true);

        // Load tour
        const tourData = await getTourById(id);
        if (!isMounted) return;
        
        if (tourData) {
          setTour(tourData);
        } else {
          setTour(null);
          setLoading(false);
          return;
        }

        // Load stops (itinerary) - don't fail if no stops
        try {
          const stopsData = await getStops(id);
          if (isMounted) {
            setStops(stopsData || []);
          }
        } catch (stopErr) {
          console.error("Error loading stops:", stopErr);
          if (isMounted) {
            setStops([]);
          }
        }

        // Load reviews (real-time) - don't fail if no reviews
        try {
          unsubscribeReviews = getReviews(id, (reviewsList) => {
            if (isMounted) {
              setReviews(reviewsList || []);
            }
          });
        } catch (reviewErr) {
          console.error("Error loading reviews:", reviewErr);
          if (isMounted) {
            setReviews([]);
          }
        }

        if (isMounted) {
          setLoading(false);
        }

      } catch (err) {
        console.error("Error loading tour:", err);
        if (isMounted) {
          setTour(null); // Set to null so error UI shows
          setLoading(false);
        }
      }
    };

    loadTourData();

    // Cleanup function
    return () => {
      isMounted = false;
      if (unsubscribeReviews && typeof unsubscribeReviews === 'function') {
        unsubscribeReviews();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]); // Only depend on id, functions are stable from context

  // Initialize map when stops are loaded
  useEffect(() => {
    if (!mapContainerRef.current || !mapboxToken || !stops.length || loading) {
      return;
    }

    // Clear existing map
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // Set Mapbox access token
    mapboxgl.accessToken = mapboxToken;

    // Get valid stops with coordinates
    const validStops = stops.filter((stop) => stop.lat && stop.lng && stop.lat !== 0 && stop.lng !== 0);

    if (validStops.length === 0) {
      return;
    }

    // Calculate center point
    const avgLat = validStops.reduce((sum, stop) => sum + stop.lat, 0) / validStops.length;
    const avgLng = validStops.reduce((sum, stop) => sum + stop.lng, 0) / validStops.length;

    // Initialize map
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [avgLng, avgLat],
      zoom: validStops.length === 1 ? 13 : 10,
    });

    mapRef.current = map;

    // Add markers for each stop
    validStops.forEach((stop, index) => {
      const el = document.createElement("div");
      el.className = "custom-marker";
      el.innerHTML = `
        <div style="
          background-color: #007AFF;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: 3px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 12px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        ">${index + 1}</div>
      `;

      const marker = new mapboxgl.Marker(el)
        .setLngLat([stop.lng, stop.lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 25 }).setHTML(
            `<strong>${stop.name}</strong><br/>${stop.description || ""}`
          )
        )
        .addTo(map);

      markersRef.current.push(marker);
    });

    // Fit map to show all stops
    if (validStops.length > 1) {
      const bounds = new mapboxgl.LngLatBounds();
      validStops.forEach((stop) => {
        bounds.extend([stop.lng, stop.lat]);
      });
      map.fitBounds(bounds, {
        padding: { top: 50, bottom: 50, left: 50, right: 50 },
        maxZoom: 15,
      });
    }

    // Cleanup function
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [stops, loading, mapboxToken]);

  // Calculate rating distribution
  const ratingDistribution = useMemo(() => {
    const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((review) => {
      if (review.rating >= 1 && review.rating <= 5) {
        dist[review.rating]++;
      }
    });
    const total = reviews.length || 1;
    return {
      5: Math.round((dist[5] / total) * 100),
      4: Math.round((dist[4] / total) * 100),
      3: Math.round((dist[3] / total) * 100),
      2: Math.round((dist[2] / total) * 100),
      1: Math.round((dist[1] / total) * 100),
    };
  }, [reviews]);

  // Share functionality
  const handleShare = async () => {
    if (!tour) return;

    const shareData = {
      title: tour.title,
      text: `${tour.title} - ${tour.description?.substring(0, 100)}...`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback: Copy to clipboard
        await navigator.clipboard.writeText(window.location.href);
        alert("Link copied to clipboard!");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        // Fallback: Copy to clipboard
        try {
          await navigator.clipboard.writeText(window.location.href);
          alert("Link copied to clipboard!");
        } catch (clipErr) {
          console.error("Error sharing:", clipErr);
          alert("Unable to share. Please copy the URL manually.");
        }
      }
    }
  };

  const handleSubmitReview = async () => {
    if (!currentUser || !reviewText.trim()) {
      alert("Please enter a review");
      return;
    }

    try {
      const review = {
        userId: currentUser.uid,
        userName: currentUser.displayName || "Anonymous",
        rating: reviewRating,
        text: reviewText,
        createdAt: new Date(),
        likedBy: [],
        comments: [],
      };

      await addReview(tour.id, review);
      setShowReviewDialog(false);
      setReviewText("");
      setReviewRating(5);
      alert("Review submitted successfully!");
    } catch (err) {
      alert(`Failed to submit review: ${err.message}`);
    }
  };

  const handleToggleLike = async (review) => {
    if (!currentUser) {
      alert("Please login to react to reviews");
      return;
    }

    try {
      const hasLiked = review.likedBy?.includes(currentUser.uid);
      await toggleReviewLike(tour.id, review.id, currentUser.uid, hasLiked);
    } catch (err) {
      alert(`Failed to update like: ${err.message}`);
    }
  };

  const handleCommentChange = (reviewId, value) => {
    setCommentDrafts((prev) => ({
      ...prev,
      [reviewId]: value,
    }));
  };

  const handleAddComment = async (reviewId) => {
    if (!currentUser) {
      alert("Please login to comment");
      return;
    }

    const text = (commentDrafts[reviewId] || "").trim();
    if (!text) {
      return;
    }

    try {
      await addReviewComment(tour.id, reviewId, {
        userId: currentUser.uid,
        userName: currentUser.displayName || "Anonymous",
        text,
        createdAt: new Date(),
      });
      setCommentDrafts((prev) => ({ ...prev, [reviewId]: "" }));
      setExpandedComments((prev) => ({ ...prev, [reviewId]: true }));
    } catch (err) {
      alert(`Failed to add comment: ${err.message}`);
    }
  };

  const toggleCommentsSection = (reviewId) => {
    setExpandedComments((prev) => ({
      ...prev,
      [reviewId]: !prev[reviewId],
    }));
  };

  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const getTimeAgo = (date) => {
    if (!date) return "";
    const now = new Date();
    const reviewDate = new Date(date);
    const diffInSeconds = Math.floor((now - reviewDate) / 1000);

    if (diffInSeconds < 60) return "just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)} weeks ago`;
    return `${Math.floor(diffInSeconds / 2592000)} months ago`;
  };

  if (loading || tourLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="text-center space-y-4">
          <div className="text-lg">Loading tour details...</div>
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!tour && !loading) {
    return (
      <div className="bg-background min-h-screen">
        <div className="space-y-4 p-8">
          <h1 className="text-2xl font-semibold">Tour not found</h1>
          <p className="text-muted-foreground">The tour you're looking for doesn't exist or has been removed.</p>
          <Button variant="outline" onClick={() => navigate("/tours")}>
            Back to Tours
          </Button>
        </div>
      </div>
    );
  }


  return (
    <div className="bg-background min-h-screen">
      {/* App Bar */}
      <div className="bg-card border-b sticky top-0 z-10">
        <div className="flex items-center justify-between p-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleShare}>
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="pb-8">
        {/* Header Image */}
        <img
          src={tour.coverUrl || "https://via.placeholder.com/400x250"}
          alt={tour.title}
          className="w-full h-[250px] object-cover"
        />

        <div className="px-4 pt-4 space-y-4">
          {/* Title and Category */}
          <div>
            <h1 className="text-2xl font-bold mb-2">{tour.title}</h1>
            <div className="inline-block px-3 py-1 bg-muted rounded-md">
              <span className="text-sm font-medium">{tour.category}</span>
            </div>
          </div>

          {/* Description */}
          <p className="text-[15px] text-foreground leading-relaxed">{tour.description}</p>

          {/* Map */}
          {stops.length > 0 && stops.some((stop) => stop.lat && stop.lng && stop.lat !== 0 && stop.lng !== 0) ? (
            <Card className="overflow-hidden">
              <div
                ref={mapContainerRef}
                className="w-full h-[300px] rounded-lg"
                style={{ minHeight: "300px" }}
              />
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <div className="w-full h-[300px] flex items-center justify-center bg-muted">
                <p className="text-muted-foreground">Map will appear when tour stops are added with coordinates</p>
              </div>
            </Card>
          )}

          {/* Itinerary */}
          <div>
            <h2 className="text-xl font-bold mb-3">Itinerary</h2>
            <div className="space-y-4">
              {stops.length > 0 ? (
                stops.map((stop, index) => (
                  <div key={stop.id} className="flex gap-3">
                    <div className="pt-1">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-[15px]">
                        Day {stop.order}: {stop.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">{stop.description}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No itinerary available</p>
              )}
            </div>
          </div>

          {/* Reviews Section */}
          <div>
            <h2 className="text-xl font-bold mb-3">Reviews</h2>
            {currentUser ? (
              <div className="mb-4">
                <Button onClick={() => setShowReviewDialog(true)}>Write a Review</Button>
              </div>
            ) : (
              <p className="mb-4 text-sm text-muted-foreground">
                Login to share your experience and interact with other travellers.
              </p>
            )}

            {/* Rating Summary */}
            <div className="flex gap-6 mb-5">
              <div className="text-center">
                <div className="text-4xl font-bold">{tour.ratingAvg.toFixed(1)}</div>
                <Star className="h-6 w-6 text-amber-500 mx-auto my-1" fill="currentColor" />
                <div className="text-sm text-muted-foreground">{tour.ratingCount} reviews</div>
              </div>
              <div className="flex-1 space-y-1">
                {[5, 4, 3, 2, 1].map((stars) => (
                  <div key={stars} className="flex items-center gap-2">
                    <span className="w-4 text-sm font-medium">{stars}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${ratingDistribution[stars]}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-xs text-muted-foreground">
                      {ratingDistribution[stars]}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Individual Reviews */}
            <div className="space-y-5">
              {reviews.length > 0 ? (
                reviews.map((review) => {
                  const likeCount = review.likedBy?.length || 0;
                  const hasLiked = currentUser ? review.likedBy?.includes(currentUser.uid) : false;
                  const comments = review.comments || [];
                  const isCommentsOpen =
                    expandedComments[review.id] ?? (comments.length > 0 ? true : false);

                  return (
                    <div key={review.id} className="flex gap-3">
                      <div className="w-11 h-11 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-medium">
                          {review.userName?.charAt(0)?.toUpperCase() || "A"}
                        </span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-[15px]">{review.userName}</span>
                          <span className="text-xs text-muted-foreground">{getTimeAgo(review.createdAt)}</span>
                        </div>
                        <div className="flex gap-1 mb-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= review.rating ? "text-amber-500 fill-current" : "text-muted-foreground/40"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-sm text-foreground mb-2">{review.text}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <button
                            className={`flex items-center gap-1 transition-colors ${
                              hasLiked ? "text-blue-600" : "hover:text-blue-600"
                            }`}
                            onClick={() => handleToggleLike(review)}
                          >
                            <ThumbsUp className="h-4 w-4" />
                            <span>{likeCount}</span>
                          </button>
                          <button
                            className="flex items-center gap-1 hover:text-primary transition-colors"
                            onClick={() => toggleCommentsSection(review.id)}
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span>{comments.length}</span>
                          </button>
                        </div>

                        {isCommentsOpen && (
                          <div className="mt-3 space-y-3">
                            <div className="space-y-2">
                              {comments.length > 0 ? (
                                comments.map((comment) => (
                                  <div
                                    key={`${review.id}_${comment.userId}_${comment.createdAt}`}
                                    className="rounded-md bg-muted px-3 py-2"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="text-sm font-medium">{comment.userName}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {getTimeAgo(comment.createdAt)}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-sm text-foreground">{comment.text}</p>
                                  </div>
                                ))
                              ) : (
                                <p className="text-sm text-muted-foreground">
                                  No comments yet. Start the conversation!
                                </p>
                              )}
                            </div>
                            {currentUser ? (
                              <div className="flex items-start gap-2">
                                <textarea
                                  value={commentDrafts[review.id] || ""}
                                  onChange={(e) => handleCommentChange(review.id, e.target.value)}
                                  placeholder="Add a comment..."
                                  className="flex-1 rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                  rows={2}
                                />
                                <Button
                                  size="sm"
                                  className="mt-1"
                                  onClick={() => handleAddComment(review.id)}
                                >
                                  Post
                                </Button>
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground">
                                Login to join the conversation.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">No reviews yet. Be the first to review!</p>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Review Dialog */}
      {showReviewDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h3 className="text-xl font-bold">Write a Review</h3>
            <div>
              <label className="block text-sm font-medium mb-2">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setReviewRating(star)}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= reviewRating ? "text-amber-500 fill-current" : "text-muted-foreground/40"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Your Review</label>
              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                className="w-full p-3 border rounded-md min-h-[100px]"
                placeholder="Share your experience..."
              />
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowReviewDialog(false);
                  setReviewText("");
                  setReviewRating(5);
                }}
              >
                Cancel
              </Button>
              <Button className="flex-1 bg-[#007AFF]" onClick={handleSubmitReview}>
                Submit
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
