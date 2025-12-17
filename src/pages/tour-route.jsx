import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import mapboxgl from "mapbox-gl"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getDraftStops, setDraftStops, clearDraftStops } from "@/store/routeDraft"
import { ExternalLink, Search, MapPin, Navigation2, X } from "lucide-react"

export function TourRoute() {
  const navigate = useNavigate()
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const [map, setMap] = useState(null)
  const normalizeStops = (rawStops) =>
    (rawStops ?? []).map((stop, index) => ({
      id: stop.id || `stop_${Date.now()}_${index}`,
      name: stop.name ?? `Stop ${index + 1}`,
      description: stop.description ?? "",
      lat: stop.lat,
      lng: stop.lng,
    }))
  const [stops, setStops] = useState(() => normalizeStops(getDraftStops()))
  const [isLoadingRoute, setIsLoadingRoute] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [currentLocation, setCurrentLocation] = useState(null)
  const stopsRef = useRef(stops)
  const searchTimeoutRef = useRef(null)
  const currentLocationMarkerRef = useRef(null)
  const isDraggingMarkerRef = useRef(false)

  // Environment variables
  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN
  const googleMapsUrl = import.meta.env.VITE_GOOGLE_MAPS_URL || "https://www.google.com/maps?q="

  // Function to open location in Google Maps
  const openInGoogleMaps = (lat, lng) => {
    const url = `${googleMapsUrl}${lat},${lng}`
    window.open(url, "_blank", "noopener,noreferrer")
  }

  // Keep stopsRef in sync and persist draft
  useEffect(() => {
    stopsRef.current = stops
    setDraftStops(stops)
  }, [stops])

  // Function to add a stop to the map
  const addStopToMap = (lat, lng) => {
    setStops((prev) => {
      const index = prev.length
      const newStop = {
        id: `stop_${Date.now()}`,
        lat,
        lng,
        name: `Stop ${index + 1}`,
        description: "",
      }
      return [...prev, newStop]
    })

    // Center map on the new location
    if (map) {
      map.flyTo({
        center: [lng, lat],
        zoom: 15,
        duration: 1000,
      })
    }
  }

  // Function to search for locations using Mapbox Geocoding API
  const searchLocations = async (query) => {
    if (!query.trim() || !mapboxToken) {
      setSearchResults([])
      setShowSearchResults(false)
            return
          }

    try {
      setIsSearching(true)
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxToken}&limit=5&types=place,address,poi`

      const response = await fetch(url)
      const data = await response.json()

      if (data.features && data.features.length > 0) {
        setSearchResults(data.features)
        setShowSearchResults(true)
      } else {
        setSearchResults([])
        setShowSearchResults(false)
      }
    } catch (error) {
      console.error("Error searching locations:", error)
      setSearchResults([])
      setShowSearchResults(false)
    } finally {
      setIsSearching(false)
    }
  }

  // Handle search input change with debounce
  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearchQuery(value)

    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    // Debounce search
    if (value.trim()) {
      searchTimeoutRef.current = setTimeout(() => {
        searchLocations(value)
      }, 300)
    } else {
      setSearchResults([])
      setShowSearchResults(false)
    }
  }

  // Handle selecting a search result - just navigate to location, don't add as stop
  const handleSelectLocation = (feature) => {
    const [lng, lat] = feature.center
    setSearchQuery(feature.place_name)
    setShowSearchResults(false)
    setSearchResults([])
    
    // Just center map on the location, don't add as stop
    if (map) {
      map.flyTo({
        center: [lng, lat],
        zoom: 15,
        duration: 1000,
      })
    }
  }

  // Function to add current location marker (different from route stops)
  const addCurrentLocationMarker = (mapInstance, lat, lng) => {
    // Remove existing current location marker if any
    if (currentLocationMarkerRef.current) {
      currentLocationMarkerRef.current.remove()
      currentLocationMarkerRef.current = null
    }

    // Create a DOM element for the current location marker
    const el = document.createElement("div")
    el.className = "current-location-marker"
    el.style.cssText = `
      background-color: #10b981;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 4px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
      cursor: pointer;
      position: relative;
    `
    
    // Add pulsing animation effect
    const pulse = document.createElement("div")
    pulse.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background-color: #10b981;
      opacity: 0.3;
      animation: pulse 2s infinite;
    `
    el.appendChild(pulse)

    // Add CSS animation if not already added
    if (!document.getElementById("current-location-pulse-style")) {
      const style = document.createElement("style")
      style.id = "current-location-pulse-style"
      style.textContent = `
        @keyframes pulse {
          0% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.3;
          }
          100% {
            transform: translate(-50%, -50%) scale(2);
            opacity: 0;
          }
        }
      `
      document.head.appendChild(style)
    }

    // Create marker
    const marker = new mapboxgl.Marker(el)
      .setLngLat([lng, lat])
      .addTo(mapInstance)

    currentLocationMarkerRef.current = marker
  }

  // Function to get user's current location
  const getMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser")
      return
    }

    setIsGettingLocation(true)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setCurrentLocation({ lat: latitude, lng: longitude })
        
        // Center map on current location
        if (map) {
          map.flyTo({
            center: [longitude, latitude],
            zoom: 15,
            duration: 1000,
          })
          
          // Add current location marker
          addCurrentLocationMarker(map, latitude, longitude)
        }
        
        setIsGettingLocation(false)
      },
      (error) => {
        console.error("Error getting location:", error)
        let errorMessage = "Unable to retrieve your location"
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location access denied. Please enable location permissions."
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information unavailable."
            break
          case error.TIMEOUT:
            errorMessage = "Location request timeout."
            break
        }
        
        alert(errorMessage)
        setIsGettingLocation(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    )
  }

  // Function to add marker (draggable)
  const addMarker = (mapInstance, stop, index, isDraggable = true) => {
    // Create a DOM element for the marker with number
    const el = document.createElement("div")
    el.className = "marker"
    el.style.cssText = `
      background-color: #2563eb;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      border: 3px solid white;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 14px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      cursor: ${isDraggable ? 'grab' : 'pointer'};
      transition: transform 0.2s, box-shadow 0.2s;
    `
    el.textContent = index

    // Create marker with draggable option
    const marker = new mapboxgl.Marker({
      element: el,
      draggable: isDraggable,
    })
      .setLngLat([stop.lng, stop.lat])
      .addTo(mapInstance)

    // Handle marker drag events to update route
    if (isDraggable) {
      marker.on("dragstart", () => {
        isDraggingMarkerRef.current = true
        el.style.cursor = 'grabbing'
        el.style.transform = 'scale(1.2)'
        el.style.zIndex = '1000'
        // Disable map drag while dragging marker
        if (mapInstance.dragPan) {
          mapInstance.dragPan.disable()
        }
      })

      marker.on("drag", () => {
        // Marker is being dragged - visual feedback only
      })

      marker.on("dragend", () => {
        el.style.cursor = 'grab'
        el.style.transform = 'scale(1)'
        el.style.zIndex = 'auto'
        
        // Re-enable map drag after a short delay
        setTimeout(() => {
          if (mapInstance.dragPan) {
            mapInstance.dragPan.enable()
          }
          // Reset drag flag after map drag is re-enabled
          setTimeout(() => {
            isDraggingMarkerRef.current = false
          }, 100)
        }, 50)
        
        // Get new position
        const newLngLat = marker.getLngLat()
        const newPosition = { lat: newLngLat.lat, lng: newLngLat.lng }
        
        // Find the marker index and update the stop
        const markerIndex = markersRef.current.findIndex((m) => m === marker)
        if (markerIndex !== -1) {
          // Update the stop in the stops array
          setStops((prev) => {
            const updated = [...prev]
            updated[markerIndex] = {
              ...updated[markerIndex],
              lat: newPosition.lat,
              lng: newPosition.lng,
            }
            return updated
          })
          
          // Route will be recalculated automatically via useEffect when stops change
        }
      })
    }

    // Change cursor on hover for draggable markers
    if (isDraggable) {
      el.addEventListener("mouseenter", () => {
        el.style.cursor = 'grab'
        el.style.boxShadow = '0 4px 8px rgba(0,0,0,0.4)'
      })
      
      el.addEventListener("mouseleave", () => {
        el.style.cursor = 'grab'
        el.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3)'
      })
    }

    markersRef.current.push(marker)
    return marker
  }

  // Function to fetch route from Mapbox Directions API
  const fetchRoute = async (stopsList) => {
    if (stopsList.length < 2 || !mapboxToken) {
      return null
    }

    try {
      setIsLoadingRoute(true)
      
      // Format coordinates for Directions API: lng,lat;lng,lat;lng,lat
      const coordinates = stopsList
        .map((stop) => `${stop.lng},${stop.lat}`)
        .join(";")

      // Mapbox Directions API endpoint
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving/${coordinates}?access_token=${mapboxToken}&geometries=geojson&steps=false&overview=full`

      const response = await fetch(url)
      const data = await response.json()

      if (data.code === "Ok" && data.routes && data.routes.length > 0) {
        // Return the route geometry
        return data.routes[0].geometry
      } else {
        console.error("Route API error:", data)
        return null
      }
    } catch (error) {
      console.error("Error fetching route:", error)
      return null
    } finally {
      setIsLoadingRoute(false)
    }
  }

  // Function to draw route between stops using Mapbox Directions API
  const drawRoute = async (mapInstance, stopsList, updateBounds = false) => {
    // Wait for style to load if not already loaded
    if (!mapInstance.isStyleLoaded()) {
      return new Promise((resolve) => {
        mapInstance.once("style.load", async () => {
          await drawRoute(mapInstance, stopsList, updateBounds)
          resolve()
        })
      })
    }

    // Remove existing route layer if it exists
    if (mapInstance.getLayer("route")) {
      mapInstance.removeLayer("route")
    }
    if (mapInstance.getSource("route")) {
      mapInstance.removeSource("route")
    }

    if (stopsList.length < 2) return

    // Fetch route from Mapbox Directions API
    const routeGeometry = await fetchRoute(stopsList)

    if (!routeGeometry) {
      // Fallback to straight line if API fails
      const coordinates = stopsList.map((stop) => [stop.lng, stop.lat])
      mapInstance.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: coordinates,
          },
        },
      })
    } else {
      // Use the route geometry from Directions API
      mapInstance.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: routeGeometry,
        },
      })
    }

    // Add route layer
    mapInstance.addLayer({
      id: "route",
      type: "line",
      source: "route",
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": "#2563eb",
        "line-width": 4,
        "line-opacity": 0.9,
      },
    })

    // Update bounds after route is drawn if requested
    if (updateBounds && stopsList.length > 0) {
      // Use route geometry for bounds if available, otherwise use stops
      const bounds = new mapboxgl.LngLatBounds()
      if (routeGeometry && routeGeometry.coordinates) {
        // Extend bounds to include all route coordinates
        routeGeometry.coordinates.forEach((coord) => {
          bounds.extend(coord)
        })
      } else {
        // Fallback to stops
        stopsList.forEach((stop) => {
          bounds.extend([stop.lng, stop.lat])
        })
      }
      mapInstance.fitBounds(bounds, {
        padding: { top: 80, bottom: 80, left: 80, right: 80 },
        maxZoom: 15,
      })
    }
  }

  // Initialize Mapbox map
  useEffect(() => {
    if (!mapContainerRef.current || !mapboxToken) {
      if (mapContainerRef.current && !mapboxToken) {
        mapContainerRef.current.innerHTML = `
            <div style="padding: 20px; text-align: center; color: #dc2626;">
            <h3 style="margin-bottom: 10px;">Mapbox Token Missing</h3>
            <p style="margin-bottom: 10px;">Please set VITE_MAPBOX_ACCESS_TOKEN in your .env file</p>
            </div>
          `
        }
      return
    }

    // Set Mapbox access token
    mapboxgl.accessToken = mapboxToken

    // Initialize map with outdoors style - perfect for tour route planning
    const mapInstance = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/outdoors-v12", // Beautiful outdoor style with terrain and natural features
      center: stops.length > 0 
        ? [stops[0].lng, stops[0].lat] 
        : [73.10683, 30.665764], // Default center (Lahore, Pakistan)
      zoom: stops.length > 0 ? 13 : 12,
    })

    // Set cursor to default (normal cursor like Google Maps)
    mapInstance.getCanvas().style.cursor = 'default'

    mapRef.current = mapInstance

    // Wait for map to load before adding markers and routes
    mapInstance.on("load", () => {
      setMap(mapInstance)

      // Set cursor to default (normal cursor like Google Maps)
      mapInstance.getCanvas().style.cursor = 'default'

      // Add navigation controls
      mapInstance.addControl(new mapboxgl.NavigationControl(), "top-right")

      // Add markers for existing stops (make them draggable)
      const currentStops = stopsRef.current
      currentStops.forEach((stop, index) => {
        addMarker(mapInstance, stop, index + 1, true) // true = draggable
      })

      // Draw route if stops exist (async, so route will appear after API call)
      if (currentStops.length > 1) {
        drawRoute(mapInstance, currentStops).catch((error) => {
          console.error("Error drawing route:", error)
        })
      }

      // Fit bounds to show all stops if they exist
      if (currentStops.length > 0) {
        const bounds = new mapboxgl.LngLatBounds()
        currentStops.forEach((stop) => {
          bounds.extend([stop.lng, stop.lat])
        })
        mapInstance.fitBounds(bounds, {
          padding: { top: 50, bottom: 50, left: 50, right: 50 },
          maxZoom: 15,
        })
      }
    })

    // Handle map click to add new marker (only if not clicking on search/controls)
    mapInstance.on("click", (e) => {
      // Don't add marker if we're currently dragging a marker
      if (isDraggingMarkerRef.current) {
        return
      }
      
      // Don't add marker if clicking on search bar or controls
      const target = e.originalEvent?.target
      if (target && (
        target.closest('[data-search-container]') ||
        target.closest('.mapboxgl-ctrl') ||
        target.closest('.marker') ||
        target.closest('.current-location-marker')
      )) {
        return
      }
      
      const { lng, lat } = e.lngLat
      addStopToMap(lat, lng)
    })

    // Keep cursor as default (normal) like Google Maps - but allow grab cursor for markers
    const canvas = mapInstance.getCanvas()
    canvas.style.cursor = 'default'
    
    // Override cursor on map interactions (but markers will have their own cursor)
    mapInstance.on("mouseenter", (e) => {
      // Don't change cursor if hovering over a marker
      const target = e.originalEvent?.target
      if (!target || !target.closest('.marker')) {
        canvas.style.cursor = 'default'
      }
    })
    
    mapInstance.on("mouseleave", () => {
      canvas.style.cursor = 'default'
    })
    
    mapInstance.on("mousemove", (e) => {
      // Don't change cursor if hovering over a marker
      const target = e.originalEvent?.target
      if (!target || !target.closest('.marker')) {
        canvas.style.cursor = 'default'
      }
    })
    
    // Map drag is handled in marker drag events
    // No need for additional handlers here since Mapbox markers handle it

    // Cleanup function
    return () => {
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      if (currentLocationMarkerRef.current) {
        currentLocationMarkerRef.current.remove()
        currentLocationMarkerRef.current = null
      }
      if (mapInstance) {
        mapInstance.remove()
      }
    }
  }, [mapboxToken])

  // Keep ref updated
  useEffect(() => {
    stopsRef.current = stops
  }, [stops])

  // Update markers and route when stops change
  useEffect(() => {
    if (!map) return

    // Wait for map style to be loaded
    const updateMap = () => {
      if (!map.isStyleLoaded()) {
        map.once("style.load", updateMap)
        return
      }

      // Clear all existing route stop markers
      markersRef.current.forEach((marker) => {
        marker.off("dragstart")
        marker.off("drag")
        marker.off("dragend")
        marker.remove()
      })
      markersRef.current = []

      // Add markers for all stops (route stops only, not current location) - make them draggable
      stops.forEach((stop, index) => {
        addMarker(map, stop, index + 1, true) // true = draggable
      })

      // Update route (pass updateBounds=true to fit bounds after route is drawn)
      if (stops.length > 1) {
        drawRoute(map, stops, true).catch((error) => {
          console.error("Error drawing route:", error)
          // If route fails, still fit bounds to stops
          const bounds = new mapboxgl.LngLatBounds()
          stops.forEach((stop) => {
            bounds.extend([stop.lng, stop.lat])
          })
          map.fitBounds(bounds, {
            padding: { top: 80, bottom: 80, left: 80, right: 80 },
            maxZoom: 15,
          })
        })
      } else {
        // Remove route if less than 2 stops
        if (map.getLayer("route")) {
          map.removeLayer("route")
        }
        if (map.getSource("route")) {
          map.removeSource("route")
        }
        
        // Fit bounds to single stop
        if (stops.length === 1) {
          map.fitBounds(
            new mapboxgl.LngLatBounds([stops[0].lng, stops[0].lat], [stops[0].lng, stops[0].lat]),
            {
              padding: { top: 80, bottom: 80, left: 80, right: 80 },
              maxZoom: 15,
            }
          )
        }
      }
    }

    updateMap()
  }, [stops, map])

  // Update current location marker when location changes
  useEffect(() => {
    if (!map || !currentLocation) return

    // Wait for map style to be loaded
    if (map.isStyleLoaded()) {
      addCurrentLocationMarker(map, currentLocation.lat, currentLocation.lng)
    } else {
      map.once("style.load", () => {
        addCurrentLocationMarker(map, currentLocation.lat, currentLocation.lng)
      })
    }
  }, [currentLocation, map])

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      const searchContainer = document.querySelector('[data-search-container]')
      if (showSearchResults && searchContainer && !searchContainer.contains(event.target)) {
        setShowSearchResults(false)
      }
    }

    if (showSearchResults) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => {
        document.removeEventListener("mousedown", handleClickOutside)
      }
    }
  }, [showSearchResults])

  const handleSave = () => {
    setDraftStops(stops)
    navigate("/tours/new")
  }

  const handleClear = () => {
    clearDraftStops()
    setStops([])
    // Clear markers from map
    if (map) {
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      
      // Remove route
      if (map.getLayer("route")) {
        map.removeLayer("route")
      }
      if (map.getSource("route")) {
        map.removeSource("route")
      }
    }
  }

  const handleRemoveStop = (index) => {
    setStops((prev) => prev.filter((_, i) => i !== index))
  }

  const handleStopFieldChange = (index, field, value) => {
    setStops((prev) => {
      const updated = [...prev]
      updated[index] = {
        ...updated[index],
        [field]: value,
      }
      return updated
    })
  }

  return (
    <div className="space-y-6 px-4 md:px-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Create Tour Route</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/tours/new")}>Cancel</Button>
          <Button onClick={handleSave}>Save Route</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0 relative">
          {/* Search Bar */}
          <div className="absolute top-4 left-4 right-4 z-10 flex gap-2" data-search-container>
            <div className="flex-1 relative">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search for a location..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onFocus={() => {
                    if (searchResults.length > 0) {
                      setShowSearchResults(true)
                    }
                  }}
                  className="pl-10 pr-10 w-full bg-background border shadow-lg"
                />
                {searchQuery && (
                  <button
                    onClick={() => {
                      setSearchQuery("")
                      setSearchResults([])
                      setShowSearchResults(false)
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              {/* Search Results Dropdown */}
              {showSearchResults && searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-card border rounded-md shadow-lg max-h-60 overflow-y-auto z-20">
                  {searchResults.map((feature, index) => (
                    <button
                      key={index}
                      onClick={() => handleSelectLocation(feature)}
                      className="w-full text-left px-4 py-3 hover:bg-muted transition-colors border-b last:border-b-0"
                    >
                      <div className="flex items-start gap-3">
                        <MapPin className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {feature.text}
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {feature.place_name}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {isSearching && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-card border rounded-md shadow-lg p-3 text-center text-sm text-muted-foreground">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent mx-auto"></div>
                </div>
              )}
            </div>
            
            {/* My Location Button */}
            <Button
              onClick={getMyLocation}
              disabled={isGettingLocation}
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
              title="Get my current location"
            >
              {isGettingLocation ? (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              ) : (
                <Navigation2 className="h-4 w-4" />
              )}
            </Button>
          </div>

          {isLoadingRoute && (
            <div className="absolute top-16 right-4 z-10 bg-blue-600 text-white px-3 py-1 rounded-md text-sm flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              Loading route...
            </div>
          )}
          
          <div 
            ref={mapContainerRef} 
            className="h-[500px] w-full rounded-md"
            style={{ minHeight: "500px", cursor: "default" }}
          />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Route Stops</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stops.length === 0 && (
              <div className="text-sm text-muted-foreground">Click on the map to add stops.</div>
            )}
            {stops.map((s, i) => (
              <div key={s.id || i} className="space-y-2 p-3 border rounded-md hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Stop {i + 1}</div>
                    <div className="text-sm text-muted-foreground">
                      Lat: {s.lat?.toFixed(5)}, Lng: {s.lng?.toFixed(5)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openInGoogleMaps(s.lat, s.lng)}
                      title="Open in Google Maps"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveStop(i)}
                      className="text-destructive hover:text-destructive"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2">
                  <label className="text-xs font-medium text-muted-foreground">Stop Name</label>
                  <Input
                    value={s.name}
                    onChange={(e) => handleStopFieldChange(i, "name", e.target.value)}
                    placeholder={`Stop ${i + 1} name`}
                  />
                </div>
                <div className="grid gap-2">
                  <label className="text-xs font-medium text-muted-foreground">Description / Instructions</label>
                  <textarea
                    value={s.description}
                    onChange={(e) => handleStopFieldChange(i, "description", e.target.value)}
                    placeholder="Add details for this stop..."
                    className="w-full rounded-md border bg-background p-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-y min-h-[70px]"
                  />
                </div>
              </div>
            ))}
            {stops.length > 0 && (
            <div className="pt-2">
                <Button variant="outline" size="sm" onClick={handleClear}>Clear All</Button>
            </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
