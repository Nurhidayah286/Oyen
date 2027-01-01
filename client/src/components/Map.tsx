import { useMemo, useEffect, useRef, useState, useCallback } from "react";
import { consumeRequest } from "@/lib/location-intent";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLandmarks } from "@/hooks/use-landmarks";
import { LandmarkPopup } from "./LandmarkPopup";
import { SearchBar } from "./SearchBar";
import { MapControls } from "./MapControls";
import { Button } from "@/components/ui/button";
import { MapPin, Eye, Menu, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Landmark } from "@shared/schema";
import type { MapBounds, MapPosition } from "@/lib/types";

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const emptyLandmarks: Landmark[] = [];

function popupText(value: string) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}

interface MapProps {
  onBoundsChange?: (bounds: MapBounds | null) => void;
  onLocationChange?: (location: { lat: number; lng: number } | null) => void;
}

export function Map({ onBoundsChange, onLocationChange }: MapProps = {}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const searchMarkerRef = useRef<L.Marker | null>(null);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<Landmark | null>(null);
  const [mapType, setMapType] = useState<'map' | 'satellite' | 'terrain'>('map');
  const [mapStats, setMapStats] = useState({ landmarkCount: 0, viewportArea: '0 km²' });
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const { toast } = useToast();

  const { data: allPlaces = emptyLandmarks, isLoading, error } = useLandmarks(bounds);

  const [category,setCategory] = useState("All pet care");
  const landmarks = useMemo(()=>allPlaces.filter(p=>p.category && (category==="All pet care" ||
    (category==="Cats mentioned" ? p.cat : p.category===category))),[category,allPlaces]);
  // Calculate distance between two points using Haversine formula
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const [limited,setLimited] = useState(false);
  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, { zoomControl: false }).setView([3.1390, 101.6869], 12); // Kuala Lumpur, Malaysia coordinates

    // Add initial tile layer
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);

    mapInstanceRef.current = map;

    // Update bounds when map moves
    const updateBounds = () => {
      const mapBounds = map.getBounds();
      const centre = map.getCenter();
      const north = Math.min(mapBounds.getNorth(), centre.lat + 0.17);
      const south = Math.max(mapBounds.getSouth(), centre.lat - 0.17);
      const east = Math.min(mapBounds.getEast(), centre.lng + 0.22);
      const west = Math.max(mapBounds.getWest(), centre.lng - 0.22);
      setLimited(north < mapBounds.getNorth() || east < mapBounds.getEast());
      const newBounds: MapBounds = {
        northEast:{lat:north,lng:east},
        southWest:{lat:south,lng:west}
      };
      setBounds(newBounds);
      onBoundsChange?.(newBounds);

      // Update stats
      const zoom = map.getZoom();
      const area = ((Math.pow(2, 18 - zoom)) / 1000).toFixed(1);
      setMapStats(prev => ({ ...prev, viewportArea: `${area} km²` }));
    };

    map.on('moveend', updateBounds);
    updateBounds(); // Initial bounds

    return () => {
      map.off('moveend', updateBounds);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update landmarks on map
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => {
      mapInstanceRef.current!.removeLayer(marker);
    });
    markersRef.current = [];

    // Add new markers for places to visit
    landmarks.forEach(landmark => {
      // Create a cute cat paw icon for places to visit
      const placeIcon = L.divIcon({
        html: `<div style="
          width: 32px; 
          height: 32px; 
          background: ${landmark.cat ? "#c54d11" : "#24665b"};
          border-radius: 50%; 
          display: flex; 
          align-items: center; 
          justify-content: center;
          box-shadow: 0 3px 12px rgba(0,0,0,0.25);
          border: 3px solid white;
          font-size: 18px;
          transform: rotate(-8deg);
        ">🐾</div>`,
        className: 'custom-paw-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
      
      const marker = L.marker([landmark.latitude, landmark.longitude], { icon: placeIcon, title: landmark.category + ": " + landmark.title });
      
      // Calculate distance if user location is available
      let distanceText = '';
      if (userLocation) {
        const distance = calculateDistance(
          userLocation.lat, 
          userLocation.lng, 
          landmark.latitude, 
          landmark.longitude
        );
        distanceText = distance < 1 
          ? `${Math.round(distance * 1000)}m away` 
          : `${distance.toFixed(1)}km away`;
      }
      
      const popupContent = `<strong>${popupText(landmark.title)}</strong><br>
                           ${popupText(landmark.location || '')}<br>
                           ${distanceText ? `<span style="color: #666; font-size: 14px;">${distanceText}</span>` : ''}`;
      
      marker.bindPopup(popupContent);
      marker.on('click', () => setSelectedLandmark(landmark));
      
      marker.addTo(mapInstanceRef.current!);
      markersRef.current.push(marker);
    });

    // Update landmark count
    setMapStats(prev => ({ ...prev, landmarkCount: landmarks.length }));
  }, [landmarks, userLocation]); // Update when landmarks or user location changes

  // Handle map type changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    // Remove existing tile layers
    mapInstanceRef.current.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        mapInstanceRef.current!.removeLayer(layer);
      }
    });

    // Add new tile layer based on type
    let tileLayer: L.TileLayer;
    switch (mapType) {
      case 'satellite':
        tileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Esri World Imagery'
        });
        break;
      case 'terrain':
        tileLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          attribution: 'OpenTopoMap | &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        });
        break;
      default:
        tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        });
    }
    
    tileLayer.addTo(mapInstanceRef.current);
  }, [mapType]);

  // Show error toast
  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: "Pet listings are unavailable. Please try again.",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleLocationSelect = useCallback((location: { lat: number; lng: number; zoom?: number }, locationData?: any) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([location.lat, location.lng], location.zoom || 15);
      
      // Remove existing search marker
      if (searchMarkerRef.current) {
        mapInstanceRef.current.removeLayer(searchMarkerRef.current);
      }
      
      // Add new search marker with custom icon
      const searchIcon = L.divIcon({
        html: '<div style="background-color: #ef4444; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>',
        className: 'custom-search-marker',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
      });
      
      // Create popup content with save option
      const popupContent = document.createElement('div');
      popupContent.innerHTML = `
        <div style="text-align: center; padding: 5px;">
          <strong>${popupText(locationData?.display_name || 'Search location')}</strong><br>
          <button id="save-search-btn" style="
            background: linear-gradient(135deg, #ff7b42, #ff9f42);
            border: none;
            color: white;
            padding: 6px 12px;
            border-radius: 8px;
            cursor: pointer;
            margin-top: 8px;
            font-size: 12px;
          ">🐾 Save to Favorites</button>
        </div>
      `;
      
      // Add click event to save button
      popupContent.querySelector('#save-search-btn')?.addEventListener('click', () => {
        const favorites = JSON.parse(localStorage.getItem('favoriteLandmarks') || '[]');
        const searchFavorite = {
          id: Date.now(), // Use timestamp as unique ID
          title: locationData?.display_name || 'Search location',
          latitude: location.lat,
          longitude: location.lng,
          wikipediaUrl: null,
          description: `Searched location: ${locationData?.display_name || 'Unknown location'}`,
          location: 'Searched Place'
        };
        
        favorites.push(searchFavorite);
        localStorage.setItem('favoriteLandmarks', JSON.stringify(favorites));
        alert('Search location saved to favorites! 🐾');
      });
      
      searchMarkerRef.current = L.marker([location.lat, location.lng], { icon: searchIcon })
        .addTo(mapInstanceRef.current)
        .bindPopup(popupContent);
    }
  }, []);

  const handleZoomIn = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  }, []);

  const handleZoomOut = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  }, []);

  const locationMarker = useRef<L.CircleMarker | null>(null);
  const [locating, setLocating] = useState(false);

  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    if (consumeRequest()) handleGetLocation();
  }, []);

  function handleGetLocation(done?: (point: {lat:number;lng:number} | null)=>void) {
    const map = mapInstanceRef.current;
    if (!map || locating) return;
    function fail(reason: string) {
      if (mapInstanceRef.current !== map) return;
      setLocating(false);
      locationMarker.current?.remove();
      setUserLocation(null);
      onLocationChange?.(null);
      if (done) done(null); else setLocationError(reason);
    }
    if (!window.isSecureContext) return fail("Location requires HTTPS or localhost.");
    if (!navigator.geolocation) return fail("This browser does not support location.");
    setLocationError("");
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(({ coords }) => {
        if (mapInstanceRef.current !== map) return;
        const point = { lat: coords.latitude, lng: coords.longitude };
        setLocating(false);
        setUserLocation(point);
        onLocationChange?.(point);
        locationMarker.current?.remove();
        locationMarker.current = L.circleMarker(point, {
          radius: 9, color: "white", fillColor: "#2563eb", fillOpacity: 1,
        }).addTo(map).bindTooltip("Your location");
        map.setView(point, 15);
        done?.(point);
      }, error => fail(error.code === 1
        ? "Location blocked. Allow location in site settings to retry."
        : error.code === 3 ? "Location timed out. Try again." : "Location unavailable. Check device settings."),
      { timeout: 10000, maximumAge: 30000, enableHighAccuracy: true });
    } catch {
      fail("Location unavailable.");
    }
  }

  return (
    <div className="relative w-full h-dvh overflow-hidden">
      {/* Map Container */}
      <div ref={mapRef} className="w-full h-full z-0" />

      {locationError && (
        <div role="alert" className="absolute top-52 left-16 right-4 max-w-xs z-20 rounded-lg bg-white shadow p-3 text-sm">
          {locationError} Search for a place or move the map instead.
          <button className="block text-orange-800 underline" onClick={() => setLocationError("")}>Dismiss</button>
        </div>
      )}
      <MapControls onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onGetLocation={()=>handleGetLocation()} locating={locating} />
      <SearchBar userLocation={userLocation} locate={handleGetLocation} locating={locating} mapCenter={()=>mapInstanceRef.current?.getCenter()} onLocationSelect={handleLocationSelect} />

      <select aria-label="Pet care category" value={category} onChange={e=>setCategory(e.target.value)}
        className="absolute z-20 top-36 left-4 md:top-20 md:left-4 bg-white border rounded-xl shadow px-2 py-1 text-sm text-orange-900">
        {["All pet care","Cats mentioned","Vet","Pet shop","Boarding","Grooming"].map(k=><option key={k}>{k}</option>)}
      </select>
      {/* Loading Overlay */}
      {isLoading && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl p-8 flex items-center space-x-4">
            <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full"></div>
            <span className="text-slate-800 font-medium">Finding pet care...</span>
          </div>
        </div>
      )}





      {/* Layer Controls */}
      <details className="absolute left-4 bottom-16 md:bottom-6 z-20">
        <summary className="cursor-pointer w-fit bg-white text-orange-900 px-3 py-2 text-sm rounded-lg shadow">Map layers</summary>
        <div className="bg-gradient-to-r from-orange-50/95 to-amber-50/95 backdrop-blur-sm rounded-xl shadow-lg border-2 border-orange-200/50 p-3">
          <div className="flex space-x-1 md:space-x-3">
            {(['map', 'satellite', 'terrain'] as const).map((type) => (
              <Button
                key={type}
                size="sm"
                variant={mapType === type ? "default" : "ghost"}
                onClick={() => setMapType(type)}
                className={mapType === type ? "bg-orange-600 text-white hover:bg-orange-700" : "text-orange-600 hover:text-orange-800 hover:bg-orange-100"}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Button>
            ))}
          </div>
        </div>
      </details>

      {/* Bottom Stats - moved left to avoid AI chat overlap */}
      <div className="absolute bottom-4 right-4 md:bottom-6 md:right-24 z-20">
        <div className="bg-gradient-to-r from-orange-50/95 to-amber-50/95 backdrop-blur-sm rounded-xl shadow-lg border-2 border-orange-200/50 px-4 py-2">
          <div className="flex items-center space-x-1 text-sm">
            <MapPin className="h-4 w-4 text-orange-600" />
            <span className="font-medium text-orange-800">{!error && !isLoading && mapStats.landmarkCount}</span>
            <span className="text-orange-600">{isLoading ? "loading" : error ? "unavailable" : landmarks.length ? (limited ? "near centre" : "pet places") : (limited ? "near centre - zoom in" : "matches - move map")}</span>
          </div>
        </div>
      </div>

      {/* Favorites Button */}
      <div className="absolute top-36 right-4 z-30">
        <Button
          size="icon"
          variant="secondary"
          onClick={() => {
            const favorites = JSON.parse(localStorage.getItem('favoriteLandmarks') || '[]');
            if (favorites.length === 0) {
              alert('No favorite places saved yet!\nClick the heart button on places to save them.');
            } else {
              // Create a better favorites display
              let favoritesDisplay = 'Your Favorite Places to Visit:\n\n';
              favorites.forEach((fav: any, index: number) => {
                favoritesDisplay += `${index + 1}. ${fav.title}\n`;
                if (fav.location) favoritesDisplay += `   Type: ${fav.location}\n`;
                if (fav.wikipediaUrl) {
                  favoritesDisplay += `   Wikipedia: Available ✓\n`;
                } else {
                  favoritesDisplay += `   Info: Search available\n`;
                }
                favoritesDisplay += '\n';
              });
              
              const userChoice = prompt(favoritesDisplay + 'Enter number to open landmark\nOr type "remove X" to delete item X\n(or cancel):');
              if (userChoice) {
                if (userChoice.toLowerCase().startsWith('remove ')) {
                  const removeIndex = Number(userChoice.split(' ')[1]) - 1;
                  if (removeIndex >= 0 && removeIndex < favorites.length) {
                    const removedItem = favorites[removeIndex];
                    favorites.splice(removeIndex, 1);
                    localStorage.setItem('favoriteLandmarks', JSON.stringify(favorites));
                    alert(`Removed "${removedItem.title}" from favorites! 💔`);
                  }
                } else if (!isNaN(Number(userChoice))) {
                  const index = Number(userChoice) - 1;
                  if (index >= 0 && index < favorites.length) {
                    const selectedFav = favorites[index];
                    if (selectedFav.wikipediaUrl) {
                      window.open(selectedFav.wikipediaUrl, '_blank');
                    } else {
                      window.open(`https://www.google.com/search?q=${encodeURIComponent(selectedFav.title + " Malaysia")}`, '_blank');
                    }
                  }
                }
              }
            }
          }}
          className="w-12 h-12 bg-gradient-to-br from-orange-100/95 to-amber-100/95 backdrop-blur-sm rounded-xl shadow-lg border-2 border-orange-200/50 hover:from-orange-200/95 hover:to-amber-200/95"
          title="View your favorite landmarks"
        >
          <span className="text-xl">🐾</span>
        </Button>
      </div>

      {/* Landmark Popup */}
      <LandmarkPopup
        landmark={selectedLandmark}
        onClose={() => setSelectedLandmark(null)}
        userLocation={userLocation}
      />
    </div>
  );
}
