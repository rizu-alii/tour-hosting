import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate, useParams } from "react-router-dom";
import { useTour } from "@/context";
import { useAuth } from "@/context";
import { getDraftStops, clearDraftStops, setDraftStops } from "@/store/routeDraft";
import { Loader2 } from "lucide-react";

export function TourEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { updateTour, getTourById, getStops, loading, error } = useTour();
  const { currentUser } = useAuth();

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    country: "",
    pricePKR: "",
    durationDays: "",
    coverUrl: "",
    startDate: "",
    endDate: "",
    description: "",
  });

  const [saving, setSaving] = useState(false);
  const [loadingTour, setLoadingTour] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [convertingImage, setConvertingImage] = useState(false);
  const [existingStops, setExistingStops] = useState([]);

  // Load tour data
  useEffect(() => {
    const loadTour = async () => {
      try {
        setLoadingTour(true);
        const tour = await getTourById(id);
        const stops = await getStops(id);

        // Format dates for date inputs
        const startDate = tour.startDate ? new Date(tour.startDate).toISOString().split('T')[0] : "";
        const endDate = tour.endDate ? new Date(tour.endDate).toISOString().split('T')[0] : "";

        setFormData({
          title: tour.title || "",
          category: tour.category || "",
          country: tour.country || "",
          pricePKR: tour.pricePKR?.toString() || "",
          durationDays: tour.durationDays?.toString() || "",
          coverUrl: tour.coverUrl || "",
          startDate: startDate,
          endDate: endDate,
          description: tour.description || "",
        });

        setImagePreview(tour.coverUrl || "");
        setExistingStops(stops);

        // Load stops into draft if any exist
        if (stops.length > 0) {
          setDraftStops(stops.map((stop) => ({
            lat: stop.lat,
            lng: stop.lng,
            name: stop.name || "",
            description: stop.description || "",
            order: stop.order || 0,
          })));
        }
      } catch (err) {
        alert(`Failed to load tour: ${err.message}`);
        navigate("/tours");
      } finally {
        setLoadingTour(false);
      }
    };

    if (id) {
      loadTour();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith("image/")) {
        setConvertingImage(true);
        setImageFile(file);
        
        // Convert image to base64 string
        const reader = new FileReader();
        reader.onloadend = () => {
          // reader.result contains the base64 string (data:image/png;base64,...)
          setImagePreview(reader.result);
          setConvertingImage(false);
        };
        reader.onerror = () => {
          alert("Failed to read image file");
          setConvertingImage(false);
        };
        reader.readAsDataURL(file);
      } else {
        alert("Please select an image file");
      }
    }
  };

  // Convert image file to base64 string
  const convertImageToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        // reader.result is the base64 string
        resolve(reader.result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.title || !formData.category || !formData.country || !formData.pricePKR || !formData.durationDays) {
      alert("Please fill in all required fields");
      return;
    }

    try {
      setSaving(true);
      
      // Convert image to base64 if provided
      let coverUrl = formData.coverUrl;
      if (imageFile) {
        coverUrl = await convertImageToBase64(imageFile);
      }
      
      const tourData = {
        agencyId: currentUser?.uid || 'anonymous',
        title: formData.title,
        category: formData.category,
        country: formData.country,
        citiesToVisit: [],
        pricePKR: parseInt(formData.pricePKR) || 0,
        durationDays: parseInt(formData.durationDays) || 0,
        coverUrl: coverUrl || "https://via.placeholder.com/400x250",
        startDate: formData.startDate ? new Date(formData.startDate) : new Date(),
        endDate: formData.endDate ? new Date(formData.endDate) : new Date(),
        description: formData.description || "",
        startingPoint: "",
        endingPoint: "",
      };

      const draftStops = getDraftStops();
      await updateTour(id, tourData, draftStops);
      
      // Clear draft stops after successful update
      clearDraftStops();
      
      alert("Tour updated successfully!");
      navigate(`/tours/${id}`);
    } catch (err) {
      alert(`Failed to update tour: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loadingTour) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 mx-8 md:px-16">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Edit Tour</h1>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tour Details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 md:max-w-4xl md:grid-cols-2">
            {/* Title spans both columns */}
            <div className="grid gap-2 md:col-span-2">
              <label className="text-sm font-medium">Title *</label>
              <input
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter tour title"
              />
            </div>

            {/* Category */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Category *</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select category</option>
                <option>Adventure</option>
                <option>Cultural</option>
                <option>Relaxation</option>
                <option>Wildlife</option>
                <option>Religious</option>
                <option>Nature</option>
                <option>Historical</option>
              </select>
            </div>

            {/* Country */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Country *</label>
              <select
                name="country"
                value={formData.country}
                onChange={handleChange}
                required
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select country</option>
                <option>United States</option>
                <option>France</option>
                <option>Japan</option>
                <option>Pakistan</option>
                <option>Peru</option>
              </select>
            </div>

            {/* Price */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Price (PKR) *</label>
              <input
                type="number"
                name="pricePKR"
                value={formData.pricePKR}
                onChange={handleChange}
                required
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter price"
              />
            </div>

            {/* Duration */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Duration (Days) *</label>
              <input
                type="number"
                name="durationDays"
                value={formData.durationDays}
                onChange={handleChange}
                required
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter duration in days"
              />
            </div>

            {/* Cover Image Upload */}
            <div className="grid gap-2 md:col-span-2">
              <label className="text-sm font-medium">Cover Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
              />
              {imagePreview && (
                <div className="mt-2">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="h-40 w-full object-cover rounded-md border"
                  />
                </div>
              )}
              {convertingImage && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Converting image...
                </div>
              )}
              {!imageFile && (
                <input
                  type="url"
                  name="coverUrl"
                  value={formData.coverUrl}
                  onChange={handleChange}
                  className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Or enter image URL (optional)"
                />
              )}
            </div>

            {/* Start Date */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Start Date</label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring date-input-white-icon"
              />
            </div>

            {/* End Date */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">End Date</label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring date-input-white-icon"
              />
            </div>

            {/* Description */}
            <div className="grid gap-2 md:col-span-2">
              <label className="text-sm font-medium">Description</label>
              <textarea
                rows={4}
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="rounded-md border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter description"
              />
            </div>
          </CardContent>
        </Card>

        {/* Tour Stops */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tour Stops</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 md:max-w-2xl">
            {existingStops.length === 0 && getDraftStops().length === 0 ? (
              <div className="text-sm text-muted-foreground">No stops added yet.</div>
            ) : (
              [...existingStops, ...getDraftStops()].map((s, i) => (
                <div key={i} className="text-sm">
                  <div className="font-medium">Stop {i + 1}</div>
                  <div className="text-muted-foreground">
                    {s.name || `Lat: ${s.lat?.toFixed(5) || 0}, Lng: ${s.lng?.toFixed(5) || 0}`}
                  </div>
                </div>
              ))
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate("/tours/route")}
            >
              + Edit Stops on Map
            </Button>
          </CardContent>
        </Card>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-2 md:max-w-4xl">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/tours")}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving || loading || convertingImage}>
            {saving || convertingImage ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {convertingImage ? "Converting..." : "Saving..."}
              </span>
            ) : (
              "Update Tour"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

