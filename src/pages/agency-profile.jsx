import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAgency } from "@/context"
import { Loader2, Building2, Phone, MapPin } from "lucide-react"

export function AgencyProfile() {
  const { agency, loading, error, updateAgency } = useAgency()
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
  })
  const [formError, setFormError] = useState("")

  useEffect(() => {
    if (agency) {
      setFormData({
        name: agency.name || "",
        phone: agency.phone || "",
        address: agency.address || "",
      })
    }
  }, [agency])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setFormError("")
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError("")

    // Validate phone number (11 digits)
    if (formData.phone && !/^\d{11}$/.test(formData.phone)) {
      setFormError("Phone number must be exactly 11 digits")
      return
    }

    try {
      setSaving(true)
      await updateAgency(formData)
      setIsEditing(false)
    } catch (err) {
      setFormError(err.message || "Failed to update agency information")
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (agency) {
      setFormData({
        name: agency.name || "",
        phone: agency.phone || "",
        address: agency.address || "",
      })
    }
    setIsEditing(false)
    setFormError("")
  }

  if (loading) {
    return (
      <div className="space-y-6 mx-8 md:px-16">
        <div className="flex h-40 items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading agency information...
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 mx-8 md:px-16">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Agency Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your agency information
          </p>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)}>
            Edit Profile
          </Button>
        )}
      </div>

      {(error || formError) && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error || formError}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Agency Information
          </CardTitle>
          <CardDescription>
            Update your agency details. This information will be visible on all your tours.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-2">
                <Label htmlFor="name">Agency Name *</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    className="pl-10"
                    placeholder="Enter agency name"
                    required
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="phone">Phone Number (11 digits) *</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    className="pl-10"
                    placeholder="12345678901"
                    pattern="\d{11}"
                    maxLength={11}
                    required
                    disabled={saving}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter 11-digit phone number (e.g., 12345678901)
                </p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="address">Address *</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="pl-10 min-h-[100px]"
                    placeholder="Enter agency address"
                    required
                    disabled={saving}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-2">
                <Label className="text-sm font-medium text-muted-foreground">Agency Name</Label>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <p className="text-base">
                    {agency?.name || "Not set"}
                  </p>
                </div>
              </div>

              <div className="grid gap-2">
                <Label className="text-sm font-medium text-muted-foreground">Phone Number</Label>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <p className="text-base">
                    {agency?.phone || "Not set"}
                  </p>
                </div>
              </div>

              <div className="grid gap-2">
                <Label className="text-sm font-medium text-muted-foreground">Address</Label>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                  <p className="text-base">
                    {agency?.address || "Not set"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

