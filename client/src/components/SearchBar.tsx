import { useRef, useState } from "react";
import { Search, X } from "lucide-react";

type Point = { lat: number; lng: number };
type Place = { lat: number; lon: number; display_name: string; kind?: string };
type Props = {
  onLocationSelect: (point: Point, data: Place) => void;
  userLocation: Point | null;
  mapCenter: () => Point | undefined;
  locate: (done: (point: Point | null) => void) => void;
  locating: boolean;
};

export function SearchBar({ onLocationSelect, userLocation, mapCenter, locate, locating }: Props) {
  const [query,setQuery] = useState("");
  const [items,setItems] = useState<Place[]>([]);
  const [message,setMessage] = useState("");
  const [choice,setChoice] = useState(false);
  const seq = useRef(0);
  function reset(value: string) {
    seq.current++;
    setQuery(value);
    setMessage("");
    setItems([]);
    setChoice(false);
  }
  async function find(point?: Point, label = "") {
    if (label && !point) return;
    reset(query);
    const id = seq.current;
    setMessage("Searching...");
    try {
      const url = point ? "/api/food-nearby" : "/api/geocode?q=" + encodeURIComponent(query.trim());
      const response = await fetch(url, point ? {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({lat:+point.lat.toFixed(3),lng:+point.lng.toFixed(3)})
      } : {});
      if (!response.ok) throw Error();
      const data: Place[] = await response.json();
      if (id !== seq.current) return;
      setItems(data);
      setMessage(data.length ? label : point ? "No food spots found within 2 km. Try another area." : "No places found in Malaysia.");
    } catch {
      if (id === seq.current) setMessage("Search unavailable. Please try again shortly.");
    }
  }
  function submit() {
    if (!query.trim()) return;
    if (!/^(makan|food|restoran|restaurants?|caf[eé]|kedai makan|tempat makan)$/i.test(query.trim())) return find();
    if (userLocation) return find(userLocation,"Near your shared location");
    reset(query);
    setChoice(true);
  }
  const food = items.some(p=>p.kind);
  return <form onSubmit={e=>{e.preventDefault();submit()}} className="absolute top-20 left-4 right-20 md:top-4 md:left-80 md:right-auto md:w-96 z-40 text-slate-800 rounded-2xl bg-white shadow-lg border border-orange-200">
    <div className="flex items-center p-2">
      <input aria-label="Search an area" className="min-w-0 flex-1 px-2 py-2 text-sm" value={query} placeholder="Search an area, e.g. Melawati" onChange={e=>reset(e.target.value)}/>
      {query && <button type="button" className="p-2" aria-label="Clear search" onClick={()=>reset("")}><X size={16}/></button>}
      <button aria-label="Search" className="rounded-xl p-2 bg-orange-700 text-white"><Search size={18}/></button>
    </div>
    {(message || choice || items.length>0) && <div className="max-h-[48dvh] overflow-auto border-t p-3 text-sm">
      <p role="status">{message}</p>
      {choice && <><p>Find food within 2 km. Share your location once or use the map centre.</p>
        <button type="button" disabled={locating} className="block py-2 font-bold text-orange-800" onClick={()=>{
          const id=seq.current;
          locate(p=>{if(id===seq.current) p ? find(p,"Near your shared location") : setMessage("Location unavailable. You can search the map instead.")});
        }}>{locating?"Locating...":"Share location"}</button></>}
      {(choice || food || /2 km/.test(message)) && <button type="button" className="py-2 underline" onClick={()=>find(mapCenter(),"Near map centre")}>Search this area</button>}
      {items.map((p,i)=><button key={i} type="button" className="block w-full text-left border-t py-2 hover:bg-orange-50" onClick={()=>{reset(p.display_name);onLocationSelect({lat:p.lat,lng:p.lon},p)}}>
        {p.display_name}<span className="block text-xs text-slate-600">{p.kind}</span>
      </button>)}
    </div>}
  </form>;
}
