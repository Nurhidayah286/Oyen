import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import type { Landmark } from "@shared/schema";
import type { MapBounds, GeocodeResult } from "@/lib/types";

// Helper function to fetch landmarks for a specific bounds
async function fetchLandmarksForBounds(bounds: MapBounds): Promise<Landmark[]> {
  const params = new URLSearchParams({
    'northEast[lat]': bounds.northEast.lat.toString(),
    'northEast[lng]': bounds.northEast.lng.toString(),
    'southWest[lat]': bounds.southWest.lat.toString(),
    'southWest[lng]': bounds.southWest.lng.toString(),
  });
  
  const response = await fetch(`/api/landmarks?${params}`, {
    credentials: "include",
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch landmarks: ${response.statusText}`);
  }
  
  return response.json() as Promise<Landmark[]>;
}

// Helper function to generate nearby areas for prefetching
function generateNearbyBounds(bounds: MapBounds): MapBounds[] {
  const latDiff = bounds.northEast.lat - bounds.southWest.lat;
  const lngDiff = bounds.northEast.lng - bounds.southWest.lng;
  
  const nearbyAreas: MapBounds[] = [];
  
  // Generate 8 surrounding areas (north, south, east, west, and 4 corners)
  const offsets = [
    { latOffset: latDiff, lngOffset: 0 }, // North
    { latOffset: -latDiff, lngOffset: 0 }, // South
    { latOffset: 0, lngOffset: lngDiff }, // East
    { latOffset: 0, lngOffset: -lngDiff }, // West
    { latOffset: latDiff, lngOffset: lngDiff }, // Northeast
    { latOffset: latDiff, lngOffset: -lngDiff }, // Northwest
    { latOffset: -latDiff, lngOffset: lngDiff }, // Southeast
    { latOffset: -latDiff, lngOffset: -lngDiff }, // Southwest
  ];
  
  offsets.forEach(({ latOffset, lngOffset }) => {
    nearbyAreas.push({
      northEast: {
        lat: bounds.northEast.lat + latOffset,
        lng: bounds.northEast.lng + lngOffset,
      },
      southWest: {
        lat: bounds.southWest.lat + latOffset,
        lng: bounds.southWest.lng + lngOffset,
      },
    });
  });
  
  return nearbyAreas;
}

export function useLandmarks(bounds: MapBounds | null) {
  return useQuery({
    queryKey: ["/api/landmarks", bounds],
    queryFn: async () => {
      if (!bounds) return [];
      return await fetchLandmarksForBounds(bounds);
    },
    enabled: !!bounds,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes - cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in memory for 10 minutes
  });
}

export function useSearchLandmarks(query: string) {
  return useQuery({
    queryKey: ["/api/landmarks/search", query],
    queryFn: async () => {
      if (!query.trim()) return [];
      
      const params = new URLSearchParams({ q: query });
      const response = await fetch(`/api/landmarks/search?${params}`, {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error(`Failed to search landmarks: ${response.statusText}`);
      }
      
      return response.json() as Promise<Landmark[]>;
    },
    enabled: query.trim().length > 0,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

export function useGeocode(query: string) {
  return useQuery({
    queryKey: ["/api/geocode", query],
    queryFn: async () => {
      if (!query.trim()) return [];
      
      const params = new URLSearchParams({ q: query });
      const response = await fetch(`/api/geocode?${params}`, {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error(`Failed to geocode: ${response.statusText}`);
      }
      
      return response.json() as Promise<GeocodeResult[]>;
    },
    enabled: query.trim().length > 2,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}
