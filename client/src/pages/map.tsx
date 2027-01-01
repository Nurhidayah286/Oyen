import { useState } from "react";
import { Map } from "@/components/Map";
import { AIAssistant } from "@/components/AIAssistant";
import { Navigation } from "@/components/Navigation";
import { useLandmarks } from "@/hooks/use-landmarks";
import type { MapBounds } from "@/lib/types";

export default function MapPage() {
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [currentBounds, setCurrentBounds] = useState<MapBounds | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  
  const { data: landmarks = [] } = useLandmarks(currentBounds);

  return (
    <div className="h-dvh w-full relative bg-orange-50">
      <Navigation />
      <Map 
        onBoundsChange={setCurrentBounds}
        onLocationChange={setUserLocation}
      />
      <AIAssistant
        landmarks={landmarks}
        userLocation={userLocation}
        isOpen={isAIOpen}
        onToggle={() => setIsAIOpen(!isAIOpen)}
      />
    </div>
  );
}
