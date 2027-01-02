import { X, ExternalLink, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Landmark } from "@shared/schema";

interface LandmarkPopupProps {
  landmark: Landmark | null;
  onClose: () => void;
  userLocation?: { lat: number; lng: number } | null;
}

export function LandmarkPopup({ landmark, onClose, userLocation }: LandmarkPopupProps) {
  if (!landmark) return null;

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

  const handleWikipediaClick = () => {
    if (landmark.wikipediaUrl) {
      window.open(landmark.wikipediaUrl, '_blank');
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: landmark.title,
          text: landmark.description,
          url: landmark.wikipediaUrl || window.location.href,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback to clipboard
      const shareText = `${landmark.title} - ${landmark.description}\n${landmark.wikipediaUrl || ''}`;
      navigator.clipboard.writeText(shareText);
    }
  };

  // Calculate real distance if user location is available
  let distance = '';
  if (userLocation) {
    const distanceKm = calculateDistance(
      userLocation.lat, 
      userLocation.lng, 
      landmark.latitude, 
      landmark.longitude
    );
    distance = distanceKm < 1 
      ? `${Math.round(distanceKm * 1000)}m away` 
      : `${distanceKm.toFixed(1)}km away`;
  }

  return (
    <div className="absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6 md:right-auto md:w-80 z-30">
      <Card className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl shadow-2xl border-2 border-orange-200 overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center">
              <span className="text-xl mr-2">🐱</span>
              <h3 className="text-lg font-bold text-orange-800 pr-2">
                {landmark.title}
              </h3>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={onClose}
              className="text-orange-500 hover:text-orange-800 h-6 w-6 flex-shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center text-sm text-orange-600 mb-3">
            <span className="flex items-center">
              {landmark.location && <span>{landmark.location}</span>}
              {distance && (
                <>
                  {landmark.location && <span className="mx-2">•</span>}
                  <span className="bg-orange-200 px-2 py-1 rounded-full text-orange-800 font-medium text-xs">
                    {distance}
                  </span>
                </>
              )}
            </span>
          </div>
          
          <p className="text-slate-700 text-sm mb-4">
            {landmark.description}
          </p>
          
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(landmark.title + " Malaysia")}`, '_blank')}
              className="text-orange-600 hover:text-orange-700 p-2 h-auto font-medium flex items-center"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Search Info
            </Button>
            

          </div>
        </CardContent>
      </Card>
    </div>
  );
}
