import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useTour } from "@/context";
import { useAuth } from "@/context";
import { getDraftStops, clearDraftStops } from "@/store/routeDraft";
import { getDraftTourForm, setDraftTourForm, clearDraftTourForm } from "@/store/tourDraft";
import { Loader2 } from "lucide-react";

export function TourCreate() {
  const navigate = useNavigate();
  const { createTour, loading, error } = useTour();
  const { currentUser } = useAuth();
  const draftStops = getDraftStops();

  // Load saved draft form data on mount
  const savedDraft = getDraftTourForm();
  const [formData, setFormData] = useState({
    title: savedDraft?.title || "",
    category: savedDraft?.category || "",
    country: savedDraft?.country || "",
    pricePKR: savedDraft?.pricePKR || "",
    durationDays: savedDraft?.durationDays || "",
    coverUrl: savedDraft?.coverUrl || "",
    startDate: savedDraft?.startDate || "",
    endDate: savedDraft?.endDate || "",
    description: savedDraft?.description || "",
  });

  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(savedDraft?.imagePreview || "");
  const [convertingImage, setConvertingImage] = useState(false);

  // Save form data to localStorage whenever it changes
  useEffect(() => {
    const draftToSave = {
      ...formData,
      imagePreview: imagePreview, // Save base64 image preview
    };
    setDraftTourForm(draftToSave);
  }, [formData, imagePreview]);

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
      
      // Convert image to base64 if provided, or use saved preview
      let coverUrl = formData.coverUrl;
      if (imageFile) {
        coverUrl = await convertImageToBase64(imageFile);
      } else if (imagePreview) {
        // Use saved image preview if available
        coverUrl = imagePreview;
      }
      
      const tourData = {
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

      const tourId = await createTour(tourData, draftStops);
      
      // Clear draft stops and form data after successful creation
      clearDraftStops();
      clearDraftTourForm();
      
      alert("Tour created successfully!");
      navigate(`/tours/${tourId}`);
    } catch (err) {
      alert(`Failed to create tour: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 mx-8 md:px-16">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Create Tour</h1>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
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
              {!imageFile && !imagePreview && (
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
            {draftStops.length === 0 ? (
              <div className="text-sm text-muted-foreground">No stops added yet.</div>
            ) : (
              draftStops.map((s, i) => (
                <div key={i} className="text-sm">
                  <div className="font-medium">Stop {i + 1}</div>
                  <div className="text-muted-foreground">
                    Lat: {s.lat.toFixed(5)}, Lng: {s.lng.toFixed(5)}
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
              + Create Stops on Map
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
              "Save Tour"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
