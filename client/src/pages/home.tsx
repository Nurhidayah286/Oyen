import { requestOnce } from "@/lib/location-intent";
import { Link, useLocation } from "wouter";
import { Cat, ArrowRight, MapPinned, MessageCircle, Heart } from "lucide-react";

function Postcard() {
  return <svg viewBox="0 0 500 450" className="w-full max-w-md mx-auto" role="img" aria-label="Oyen the orange cat in front of the Petronas Twin Towers">
    <defs>
      <clipPath id="arch"><rect x="25" y="10" width="450" height="425" rx="205"/></clipPath>
      <pattern id="windows" width="9" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 2H9" stroke="#f5edd5" strokeWidth="3"/>
      </pattern>
    </defs>
    <g clipPath="url(#arch)">
      <path fill="#acded4" d="M0 0H500V450H0z"/>
      <circle cx="183" cy="149" r="90" fill="#ffda77"/>
      <path d="M20 166h155q0-17-31-17q-32-57-58 0q-50-5-66 17M350 114h130q-27-20-46-14q-32-41-50 0q-24-1-34 14" fill="#fffaeb"/>
      <path stroke="#1c5048" strokeWidth="3" d="M180 88q9-4 15 4q3-9 13-10m-57 35q8-2 12 4q5-7 11-7" fill="none"/>
      {[258,334].map(x=><g key={x} transform={'translate('+x+' 0)'}>
        <path d="M0 53v66" stroke="#22534e" strokeWidth="4"/>
        <path id={'tower'+x} d="M-29 343V172h6v-38h7v-25h8V89L0 69l8 20v20h8v25h7v38h6v171Z" fill="#357772"/>
        <use href={'#tower'+x} fill="url(#windows)"/>
      </g>)}
      <path d="M281 186h30m-30 24 15-22 15 22" stroke="#235751" strokeWidth="6" fill="none"/>
      <path d="M0 325Q60 230 132 299Q285 213 360 284Q417 207 500 221V450H0" fill="#448976"/>
      <path d="M0 269Q75 253 198 363Q390 254 500 314V450H0" fill="#164e43"/>
      <g stroke="#482e22" strokeLinejoin="round" strokeLinecap="round" strokeWidth="6">
        <path d="M104 451Q104 355 212 337Q316 343 326 450" fill="#ee792f"/>
        <path d="M101 259Q86 207 99 167Q144 175 165 209Q209 198 252 210Q291 166 319 169Q330 218 312 259C379 406 44 404 101 259Z" fill="#ff963d"/>
        <path d="M114 229l-2-36 33 24m130 0 31-24-4 39" fill="#f38e78" stroke="none"/>
        <path d="M181 211l6 22m21-25v31m26-27-6 20" stroke="#cc5c24" strokeWidth="10"/>
        <ellipse cx="208" cy="314" rx="69" ry="41" fill="#fff1cf" stroke="none"/>
        <path d="M141 280q12-19 25 0m80 0q12-19 25 0M192 316q8 9 16-3q7 12 16 3M202 306h12l-6 7Z" fill="none"/>
        <path d="M124 299l-51-9m51 22-56 6m221-19 55-11m-54 23 53 9" strokeWidth="4"/>
        <path d="M138 361l85 57 60-62q-72 25-145 5Z" fill="#22928b"/>
      </g>
    </g>
  </svg>;
}

export default function Home() {
  const [, navigate] = useLocation();
  return <main className="min-h-screen bg-[#fff9ee] text-[#173f38]">
    <div className="mx-auto max-w-6xl px-6 sm:px-10">
      <header className="flex items-center justify-between py-6 border-b border-[#173f38]/15">
        <span className="flex items-center gap-2 text-3xl font-black tracking-tight"><Cat className="text-orange-600" size={34}/>Oyen</span>
        <nav className="flex gap-4 sm:gap-8 text-sm font-semibold">
          <Link href="/map" className="hover:underline">Map</Link>
          
        </nav>
      </header>
      <section className="grid md:grid-cols-2 items-center gap-6 py-10 lg:py-16">
        <div>
          <p className="uppercase text-xs tracking-[.18em] font-bold text-[#a7461e]">Malaysia?s cat care map</p>
          <h1 className="mt-5 text-5xl lg:text-7xl font-black tracking-tighter leading-[1.04]">Find cat care<br/>with <span className="text-[#ce501c]">Oyen.</span></h1>
          <p className="mt-5 max-w-md text-lg text-[#48605a]">Find vets, pet shops, groomers and cat hotels near you. Ask Oyen in English or Bahasa Melayu.</p>
          <Link href="/map" className="mt-7 inline-flex items-center gap-4 bg-[#164e43] hover:bg-[#23665a] text-white rounded-full py-4 px-6 font-semibold">Explore the map <ArrowRight size={19}/></Link>
          <button className="ml-2 mt-3 rounded-full px-4 py-3 border border-[#164e43] font-semibold" onClick={()=>{requestOnce(); navigate("/map")}}>Share location</button>
          <p className="mt-3 text-sm text-[#53665e]">Start in Kuala Lumpur or share your location once. Choose a service on the map. Map services receive the area you view.</p>
        </div>
        <Postcard/>
      </section>
      <section aria-label="Getting started" className="grid md:grid-cols-3 gap-6 border-t border-[#173f38]/15 py-8">
        {([[MapPinned,"Find pet care","Search for a town or tap the arrow to find yourself."],[MessageCircle,"Ask Oyen","Tap the cat and try “Mana klinik haiwan terdekat?”"],[Heart,"Save a favourite","Tap the heart on a place to keep it on this device."]] as const).map(([Icon,title,copy])=>
          <div key={String(title)} className="flex gap-3"><Icon className="shrink-0 text-orange-700"/><div><h2 className="font-bold">{String(title)}</h2><p className="mt-1 text-sm text-[#48605a]">{String(copy)}</p></div></div>)}
      </section>
    </div>
  </main>;
}
