import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Cat-themed icons as SVG components
const CatMapIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    {/* Cat head with map pin */}
    <path d="M12 2L10 0L8 2L10 4L12 2ZM16 2L14 0L16 4L18 2L16 2Z" fill="#f97316"/>
    <circle cx="12" cy="8" r="6" fill="#f97316"/>
    <circle cx="10" cy="6" r="1" fill="#000"/>
    <circle cx="14" cy="6" r="1" fill="#000"/>
    <path d="M9 9C9 9.5 9.5 10 12 10C14.5 10 15 9.5 15 9" stroke="#000" strokeWidth="1" fill="none"/>
    <path d="M12 10L12 12" stroke="#000" strokeWidth="1"/>
    <circle cx="12" cy="16" r="2" fill="#f97316"/>
  </svg>
);

const CatFoodIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    {/* Cat head with food bowl */}
    <path d="M10 2L8 0L6 2L8 4L10 2ZM18 2L16 0L18 4L20 2L18 2Z" fill="#f97316"/>
    <circle cx="12" cy="6" r="5" fill="#f97316"/>
    <circle cx="10" cy="4" r="0.8" fill="#000"/>
    <circle cx="14" cy="4" r="0.8" fill="#000"/>
    <path d="M9 7C9 7.3 9.5 8 12 8C14.5 8 15 7.3 15 7" stroke="#000" strokeWidth="1" fill="none"/>
    {/* Food bowl */}
    <ellipse cx="12" cy="18" rx="6" ry="3" fill="#f97316"/>
    <ellipse cx="12" cy="16" rx="5" ry="2" fill="#ff8c42"/>
    <circle cx="10" cy="16" r="0.5" fill="#8b4513"/>
    <circle cx="12" cy="16" r="0.5" fill="#8b4513"/>
    <circle cx="14" cy="16" r="0.5" fill="#8b4513"/>
  </svg>
);

export function Navigation() {
  const [location] = useLocation();

  return (
    <nav className="fixed top-4 left-4 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border rounded-lg p-2 shadow-lg">
      <div className="flex gap-1">
        <Link className="self-center px-1 font-bold text-orange-800" href="/">Oyen</Link>
        <Link href="/map">
          <Button
            variant={location === "/map" ? "default" : "ghost"}
            size="sm"
            className={cn(
              "flex items-center gap-1",
              location === "/map" ? "bg-orange-500 text-white hover:bg-orange-600" : "hover:bg-orange-100"
            )}
          >
            <CatMapIcon className={cn("h-4 w-4", location === "/map" ? "text-white" : "text-orange-500")} />
            Map
          </Button>
        </Link>
        
      </div>
    </nav>
  );
}