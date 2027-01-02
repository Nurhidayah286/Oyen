import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { aiConfigured, getAIAssistance, getLandmarkInsights, AIAssistantRequest } from "./ai-assistant";
const searchSchema = z.object({
  q: z.string().min(1),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Get landmarks within map bounds
  app.get("/api/landmarks", async (req, res) => {
    try {
      const query = req.query as any;
      
      // Extract coordinates safely
      const northEast = {
        lat: parseFloat(query.northEast?.lat),
        lng: parseFloat(query.northEast?.lng)
      };
      const southWest = {
        lat: parseFloat(query.southWest?.lat),
        lng: parseFloat(query.southWest?.lng)
      };
      
      
      // Simple validation
      if (isNaN(northEast.lat) || isNaN(northEast.lng) || isNaN(southWest.lat) || isNaN(southWest.lng)) {
        console.log("Invalid coordinates, returning empty array");
        return res.json([]);
      }
      
      res.json(await fetchPetPlaces(northEast,southWest));
    } catch (error) {
      console.error("Error fetching landmarks:", error);
      res.status(500).json({ message: "Failed to fetch landmarks" });
    }
  });

  // Search landmarks
  app.get("/api/landmarks/search", async (req, res) => {
    try {
      const { q } = searchSchema.parse(req.query);
      const landmarks = await storage.getLandmarksBySearch(q);
      res.json(landmarks);
    } catch (error) {
      console.error("Error searching landmarks:", error);
      res.status(500).json({ message: "Failed to search landmarks" });
    }
  });

  let nextGeocode = 0;
  const cache = new Map<string,any>();
  app.post("/api/food-nearby", async (req,res)=>{
    const parsed = z.object({lat:z.number().min(-90).max(90),lng:z.number().min(-180).max(180)}).safeParse(req.body);
    if (!parsed.success) return res.sendStatus(400);
    const {lat,lng}=parsed.data;
    const query = `[out:json][timeout:14];nwr(around:2000,${lat},${lng})["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream)$"]["name"];out center;`;
    try {
      const response = await fetch("https://overpass-api.de/api/interpreter", {
      headers:{"User-Agent":"OyenMalaysia/1.0 (https://github.com/Nurhidayah286/Oyen)","Accept":"application/json"},
        method:"POST", body:new URLSearchParams({data:query}), signal:AbortSignal.timeout(18000)
      });
      if (!response.ok) throw Error();
      const data=await response.json();
      if (data.remark || !Array.isArray(data.elements)) throw Error();
      const places=data.elements.flatMap((el:any)=>{
        const p=el.center || el;
        if (!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||!el.tags?.name) return [];
        const distance=Math.round(111195*Math.hypot(p.lat-lat,(p.lon-lng)*Math.cos(lat*Math.PI/180)));
        return distance>2000 ? [] : [{lat:p.lat,lon:p.lon,display_name:el.tags.name,distance,
          kind:el.tags.amenity.replaceAll("_"," ")+" - ~"+distance+" m"}];
      });
      res.set("Cache-Control","no-store").json(places.sort((a:any,b:any)=>a.distance-b.distance).slice(0,12));
    } catch {res.sendStatus(503)}
  });

  // Geocode location for search
  app.get("/api/geocode", async (req, res) => {
    try {
      const { q } = searchSchema.parse(req.query);
      if (q.length > 120) return res.sendStatus(400);
      const key=q.trim().toLowerCase();
      if (cache.has(key)) return res.json(cache.get(key));
      if (Date.now()<nextGeocode) return res.sendStatus(429);
      nextGeocode=Date.now()+1050;
      const result = await geocodeLocation(q);
      if(cache.size>=100) cache.delete(cache.keys().next().value!);
      cache.set(key,result);
      res.json(result);
    } catch (error) {
      console.error("Error geocoding:", error);
      res.status(500).json({ message: "Failed to geocode location" });
    }
  });

  // AI Assistant chat endpoint
  app.post("/api/ai/chat", async (req, res) => {
    if (!aiConfigured) return res.status(503).json({ message: "AI unavailable" });
    try {
      if (typeof req.body?.query !== "string" || !req.body.query.trim()) {
        return res.status(400).json({ message: "Enter a question" });
      }
      const aiRequest: AIAssistantRequest = req.body;
      const response = await getAIAssistance(aiRequest);
      res.json(response);
    } catch (error) {
      console.error("AI Assistant error:", error);
      res.status(503).json({ message: "AI unavailable" });
    }
  });

  // Get AI insights for a specific landmark
  app.post("/api/ai/landmark-insights", async (req, res) => {
    if (!aiConfigured) return res.status(503).json({ message: "AI unavailable" });
    try {
      const { landmark } = req.body;
      const insights = await getLandmarkInsights(landmark);
      res.json({ insights });
    } catch (error) {
      console.error("Landmark insights error:", error);
      res.status(500).json({ message: "Failed to get landmark insights" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

async function fetchPetPlaces(ne:{lat:number;lng:number},sw:{lat:number;lng:number}) {
  if (![ne.lat,ne.lng,sw.lat,sw.lng].every(Number.isFinite) || ne.lat<=sw.lat || ne.lng<=sw.lng) return [];
  // Older clients may send an oversized viewport.
  const lat=(ne.lat+sw.lat)/2, lng=(ne.lng+sw.lng)/2;
  ne={lat:Math.min(ne.lat,lat+0.17),lng:Math.min(ne.lng,lng+0.22)};
  sw={lat:Math.max(sw.lat,lat-0.17),lng:Math.max(sw.lng,lng-0.22)};
  const box=[sw.lat,sw.lng,ne.lat,ne.lng].join(",");
  const query=`[out:json][timeout:15];(
    nwr["amenity"~"^(veterinary|animal_boarding|animal_grooming)$"]["name"](${box});
    nwr["shop"~"^(pet|pet_grooming)$"]["name"](${box});
    nwr["name"~"cat hotel|hotel kucing|cat boarding|pet grooming|cat grooming|klinik haiwan|kedai haiwan",i](${box});
  );out center 180;`;
  const response=await fetch("https://overpass-api.de/api/interpreter",{
      headers:{"User-Agent":"OyenMalaysia/1.0 (https://github.com/Nurhidayah286/Oyen)","Accept":"application/json"},
    method:"POST",body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(19000)
  });
  if(!response.ok) throw Error("Map provider unavailable");
  const data=await response.json();
  if(data.remark||!Array.isArray(data.elements)) throw Error("Incomplete map data");
  return data.elements.flatMap((el:any)=>{
    const p=el.center||el,t=el.tags;
    if(!t?.name||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)) return [];
    const cat=/\b(cats?|kucing|feline)\b/i.test([t.name,t.animal_boarding,t.veterinary,t.pet].join(" "));
    if(!cat && /^(dogs?|canine)$/i.test(t.animal_boarding||t.veterinary||t.pet||"")) return [];
    const category=t.amenity==="veterinary"||/klinik haiwan/i.test(t.name)?"Vet":
      t.amenity==="animal_boarding"||/cat hotel|hotel kucing|cat boarding/i.test(t.name)?"Boarding":
      t.amenity==="animal_grooming"||t.shop==="pet_grooming"||/grooming/i.test(t.name)?"Grooming":"Pet shop";
    return [{id:el.id*10+({node:1,way:2,relation:3}[el.type as string]||0),title:t.name,
      latitude:p.lat,longitude:p.lon,category,cat,
      description:category+(cat?" - Cats mentioned in listing.":" - Cat services unconfirmed.")+" Contact the venue before visiting.",
      location:[t["addr:street"],t["addr:city"]].filter(Boolean).join(", ")}];
  }).sort((a:any,b:any)=>Number(b.cat)-Number(a.cat));
}

async function geocodeLocation(query: string) {
  // OSM neighbourhood centre: https://mapcarta.com/37846966
  if (/^(?:taman\s+)?melawati(?:,?\s+selangor)?$/i.test(query.trim())) {
    return [{display_name:"Taman Melawati, Selangor",lat:3.2083,lon:101.7525}];
  }
  try {
    // Use Nominatim (OpenStreetMap) geocoding service
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=my&limit=5`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'OyenMalaysia/1.0 (https://github.com/Nurhidayah286/Oyen)'
      }
    });

    if (!response.ok) {
      throw new Error(`Geocoding API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    return data.map((item: any) => ({
      display_name: item.display_name,
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
      boundingbox: item.boundingbox,
    }));
  } catch (error) {
    throw new Error("Search temporarily unavailable");
  }
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371000; // Earth's radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}
