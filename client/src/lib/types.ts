export interface MapBounds {
  northEast: {
    lat: number;
    lng: number;
  };
  southWest: {
    lat: number;
    lng: number;
  };
}

export interface GeocodeResult {
  display_name: string;
  lat: number;
  lon: number;
  boundingbox: [string, string, string, string];
}

export interface MapPosition {
  lat: number;
  lng: number;
  zoom: number;
}
