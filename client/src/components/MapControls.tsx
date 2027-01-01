import { Plus, Minus, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MapControlsProps {
  locating: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onGetLocation: () => void;
}

export function MapControls({ onZoomIn, onZoomOut, onGetLocation, locating }: MapControlsProps) {
  return (
    <div className="absolute top-48 md:top-36 left-4 flex flex-col gap-2 z-20">
      <Button
        size="sm"
        variant="outline"
        onClick={onZoomIn}
        className="bg-white hover:bg-gray-50 shadow-lg"
        aria-label="Zoom in"
      >
        <Plus className="h-4 w-4" />
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={onZoomOut}
        className="bg-white hover:bg-gray-50 shadow-lg"
        aria-label="Zoom out"
      >
        <Minus className="h-4 w-4" />
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={locating}
        aria-busy={locating}
        title="Get my location"
        onClick={onGetLocation}
        className="bg-white hover:bg-gray-50 shadow-lg"
        aria-label="Get my location"
      >
        <Navigation className={locating ? "h-4 w-4 animate-pulse" : "h-4 w-4"} />
      </Button>
    </div>
  );
}
