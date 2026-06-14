import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Map } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { GeminiInsightsPanel } from "@/components/GeminiInsightsPanel";

export const Route = createFileRoute("/government/heatmap")({
  head: () => ({ meta: [{ title: "Health Heat Map" }] }),
  component: HeatMapPage,
});

const LAYERS = [
  { id: "readiness",         label: "Healthcare Readiness",  desc: "Combined disease + resource readiness score — where healthcare system is least prepared" },
  { id: "disease-risk",      label: "Disease Risk",          desc: "Overall disease call pressure by district/village" },
  { id: "outbreak",          label: "Outbreak Clusters",     desc: "Active fever, respiratory, diarrhea and vector-borne clusters" },
  { id: "maternal-child",    label: "Maternal & Child",      desc: "High-risk pregnancies, child malnutrition, newborn danger" },
  { id: "medicine-shortage", label: "Medicine Shortage",     desc: "PHC areas where stock is insufficient vs predicted demand" },
] as const;
type LayerId = (typeof LAYERS)[number]["id"];

type Pt = { name:string; state:string; district:string; lat:number; lng:number; score:number; detail:string; likelihood:number; impact:number; };

const DATA: Record<LayerId, Pt[]> = {
  readiness: [
    { name:"PHC Sagar-1",      state:"Madhya Pradesh",   district:"Sagar",          lat:23.85, lng:78.74, score:84, likelihood:5, impact:5, detail:"Fever surge + ORS shortage + only 1 ambulance" },
    { name:"PHC Adilabad",     state:"Telangana",        district:"Adilabad",       lat:19.67, lng:78.53, score:77, likelihood:4, impact:5, detail:"Multi-condition surge, weak PHC coverage" },
    { name:"PHC Tirap",        state:"Arunachal Pradesh",district:"Tirap",          lat:27.02, lng:95.63, score:72, likelihood:4, impact:4, detail:"No road ambulance, critical terrain" },
    { name:"PHC Balrampur",    state:"Uttar Pradesh",    district:"Balrampur",      lat:27.43, lng:82.18, score:80, likelihood:5, impact:4, detail:"8 maternal deaths this month" },
    { name:"PHC Mon",          state:"Nagaland",         district:"Mon",            lat:26.72, lng:95.02, score:68, likelihood:3, impact:4, detail:"No specialist within 60km" },
    { name:"PHC Kurnool",      state:"Andhra Pradesh",   district:"Kurnool",        lat:15.83, lng:78.04, score:62, likelihood:4, impact:3, detail:"Heat wave impact on elderly" },
    { name:"PHC Giridih",      state:"Jharkhand",        district:"Giridih",        lat:24.19, lng:86.30, score:52, likelihood:3, impact:3, detail:"Respiratory calls rising" },
    { name:"PHC Pithoragarh",  state:"Uttarakhand",      district:"Pithoragarh",    lat:29.58, lng:80.22, score:58, likelihood:3, impact:3, detail:"Remote terrain, seasonal road closure" },
    { name:"PHC Barmer",       state:"Rajasthan",        district:"Barmer",         lat:25.75, lng:71.39, score:61, likelihood:4, impact:3, detail:"Gynecologist 42km away" },
    { name:"PHC Purulia",      state:"West Bengal",      district:"Purulia",        lat:23.33, lng:86.36, score:55, likelihood:3, impact:3, detail:"Dengue cluster forming" },
    { name:"PHC Nandurbar",    state:"Maharashtra",      district:"Nandurbar",      lat:21.37, lng:74.24, score:35, likelihood:2, impact:2, detail:"Tribal area, limited PHC access" },
    { name:"PHC Banda",        state:"Uttar Pradesh",    district:"Banda",          lat:25.47, lng:80.33, score:41, likelihood:2, impact:2, detail:"Diabetes calls rising" },
    { name:"PHC Dahod",        state:"Gujarat",          district:"Dahod",          lat:22.83, lng:74.25, score:48, likelihood:2, impact:2, detail:"Seasonal fever increase" },
    { name:"PHC Mewat",        state:"Haryana",          district:"Mewat",          lat:28.05, lng:77.01, score:42, likelihood:2, impact:2, detail:"NCDs rising in rural areas" },
    { name:"PHC East Khasi",   state:"Meghalaya",        district:"East Khasi",     lat:25.57, lng:91.88, score:38, likelihood:2, impact:2, detail:"Malaria precaution needed" },
    { name:"PHC Bishnupur",    state:"Manipur",          district:"Bishnupur",      lat:24.63, lng:93.77, score:44, likelihood:2, impact:2, detail:"Vector control active" },
    { name:"PHC Dhalai",       state:"Tripura",          district:"Dhalai",         lat:23.81, lng:91.81, score:45, likelihood:2, impact:2, detail:"Malaria endemic zone" },
    { name:"PHC Chamba",       state:"Himachal Pradesh", district:"Chamba",         lat:32.55, lng:76.13, score:33, likelihood:2, impact:2, detail:"Winter access limited" },
    { name:"PHC Gaya",         state:"Bihar",            district:"Gaya",           lat:24.79, lng:85.00, score:28, likelihood:1, impact:2, detail:"Malnutrition screening needed" },
    { name:"PHC Kalahandi",    state:"Odisha",           district:"Kalahandi",      lat:19.91, lng:83.17, score:18, likelihood:1, impact:1, detail:"Adequate coverage" },
    { name:"PHC Kanker",       state:"Chhattisgarh",     district:"Kanker",         lat:20.27, lng:81.49, score:22, likelihood:1, impact:1, detail:"Routine monitoring" },
    { name:"PHC Dharmapuri",   state:"Tamil Nadu",       district:"Dharmapuri",     lat:12.13, lng:78.16, score:15, likelihood:1, impact:1, detail:"Strong PHC network" },
    { name:"PHC Raichur",      state:"Karnataka",        district:"Raichur",        lat:16.20, lng:77.36, score:30, likelihood:2, impact:1, detail:"Seasonal monitoring" },
    { name:"PHC Mansa",        state:"Punjab",           district:"Mansa",          lat:29.99, lng:75.39, score:25, likelihood:1, impact:1, detail:"Good coverage" },
    { name:"PHC Wayanad",      state:"Kerala",           district:"Wayanad",        lat:11.61, lng:76.08, score:50, likelihood:3, impact:2, detail:"Leptospirosis risk" },
  ],
  "disease-risk": [
    { name:"Varanasi",     state:"Uttar Pradesh",   district:"Varanasi",       lat:25.31, lng:82.97, score:82, likelihood:5, impact:5, detail:"FEVER+RESPIRATORY cluster - 63 calls in 7d" },
    { name:"Bhadradri",    state:"Telangana",        district:"Bhadradri",      lat:17.59, lng:80.87, score:76, likelihood:5, impact:4, detail:"Multi-fever outbreak, 52 active" },
    { name:"Muzaffarpur",  state:"Bihar",            district:"Muzaffarpur",    lat:26.12, lng:85.39, score:71, likelihood:4, impact:4, detail:"Dengue cluster - 38 high-risk calls" },
    { name:"Murshidabad",  state:"West Bengal",      district:"Murshidabad",    lat:24.18, lng:88.27, score:65, likelihood:4, impact:4, detail:"Diarrheal disease spike - 44 calls" },
    { name:"Gadchiroli",   state:"Maharashtra",      district:"Gadchiroli",     lat:20.18, lng:80.00, score:67, likelihood:4, impact:4, detail:"Malnutrition + fever - 48 calls" },
    { name:"Koraput",      state:"Odisha",           district:"Koraput",        lat:18.81, lng:82.71, score:58, likelihood:3, impact:3, detail:"Malaria endemic - 29 cases" },
    { name:"Kokrajhar",    state:"Assam",            district:"Kokrajhar",      lat:26.40, lng:90.27, score:60, likelihood:3, impact:3, detail:"Malaria + respiratory - 34 calls" },
    { name:"Churachandpur",state:"Manipur",          district:"Churachandpur",  lat:24.33, lng:93.68, score:55, likelihood:3, impact:3, detail:"Japanese Encephalitis risk" },
    { name:"Bastar",       state:"Chhattisgarh",     district:"Bastar",         lat:19.31, lng:81.95, score:53, likelihood:3, impact:3, detail:"Vector-borne - 31 calls" },
    { name:"Shivpuri",     state:"Madhya Pradesh",   district:"Shivpuri",       lat:25.43, lng:77.66, score:39, likelihood:2, impact:2, detail:"Typhoid cases - 17 flagged" },
    { name:"Jaisalmer",    state:"Rajasthan",        district:"Jaisalmer",      lat:26.91, lng:70.90, score:47, likelihood:2, impact:2, detail:"Heatstroke - 21 calls" },
    { name:"Lohardaga",    state:"Jharkhand",        district:"Lohardaga",      lat:23.43, lng:84.68, score:44, likelihood:2, impact:2, detail:"TB follow-up - 22 active" },
    { name:"Ri Bhoi",      state:"Meghalaya",        district:"Ri Bhoi",        lat:25.98, lng:91.83, score:37, likelihood:2, impact:2, detail:"Monsoon illness" },
    { name:"Gomati",       state:"Tripura",          district:"Gomati",         lat:23.50, lng:91.50, score:48, likelihood:2, impact:2, detail:"Vector breeding season" },
    { name:"Tapi",         state:"Gujarat",          district:"Tapi",           lat:21.12, lng:73.41, score:31, likelihood:2, impact:1, detail:"Routine surveillance" },
    { name:"Palwal",       state:"Haryana",          district:"Palwal",         lat:28.14, lng:77.33, score:33, likelihood:2, impact:1, detail:"Dengue precaution" },
    { name:"Bidar",        state:"Karnataka",        district:"Bidar",          lat:17.91, lng:77.52, score:42, likelihood:2, impact:2, detail:"Respiratory ILI" },
    { name:"Ariyalur",     state:"Tamil Nadu",       district:"Ariyalur",       lat:11.14, lng:79.08, score:29, likelihood:1, impact:1, detail:"Post-monsoon normal" },
    { name:"Visakhapatnam",state:"Andhra Pradesh",   district:"Visakhapatnam",  lat:17.68, lng:83.21, score:24, likelihood:1, impact:1, detail:"Adequate response" },
    { name:"Fatehgarh",    state:"Punjab",           district:"Fatehgarh",      lat:30.64, lng:76.38, score:20, likelihood:1, impact:1, detail:"Controlled" },
  ],
  outbreak: [
    { name:"Ballia",       state:"Uttar Pradesh",    district:"Ballia",       lat:25.76, lng:84.15, score:88, likelihood:5, impact:5, detail:"FEVER OUTBREAK - 74 calls in 5d, daily rise" },
    { name:"Sukma",        state:"Chhattisgarh",     district:"Sukma",        lat:18.39, lng:81.66, score:80, likelihood:5, impact:5, detail:"CRITICAL - malaria+diarrhea surge" },
    { name:"Mancherial",   state:"Telangana",        district:"Mancherial",   lat:18.87, lng:79.46, score:74, likelihood:4, impact:5, detail:"Multi-district fever spread" },
    { name:"Samastipur",   state:"Bihar",            district:"Samastipur",   lat:25.87, lng:85.78, score:79, likelihood:5, impact:4, detail:"RESPIRATORY - 58 cough+fever cases" },
    { name:"Tamenglong",   state:"Manipur",          district:"Tamenglong",   lat:24.98, lng:93.50, score:65, likelihood:4, impact:4, detail:"Japanese Encephalitis cluster" },
    { name:"Jalpaiguri",   state:"West Bengal",      district:"Jalpaiguri",   lat:26.54, lng:88.72, score:70, likelihood:4, impact:4, detail:"Diarrheal cluster - 43 calls, ORS shortage" },
    { name:"Palakkad",     state:"Kerala",           district:"Palakkad",     lat:10.78, lng:76.65, score:60, likelihood:3, impact:4, detail:"Nipah precaution zone active" },
    { name:"Mandla",       state:"Madhya Pradesh",   district:"Mandla",       lat:22.60, lng:80.37, score:67, likelihood:4, impact:3, detail:"Viral fever cluster - 49 calls" },
    { name:"Nagaon",       state:"Assam",            district:"Nagaon",       lat:26.35, lng:92.68, score:62, likelihood:3, impact:3, detail:"Dengue+Malaria co-infection - 31 cases" },
    { name:"Longleng",     state:"Nagaland",         district:"Longleng",     lat:26.60, lng:94.73, score:58, likelihood:3, impact:3, detail:"Kala-azar follow-up needed" },
    { name:"Nabarangpur",  state:"Odisha",           district:"Nabarangpur",  lat:19.23, lng:82.55, score:55, likelihood:3, impact:3, detail:"Typhoid cluster - contaminated water" },
    { name:"Lohit",        state:"Arunachal Pradesh",district:"Lohit",        lat:28.07, lng:96.18, score:45, likelihood:2, impact:2, detail:"Border area ILI cases" },
    { name:"Lunglei",      state:"Mizoram",          district:"Lunglei",      lat:22.88, lng:92.73, score:53, likelihood:3, impact:3, detail:"Scrub typhus - 18 reported" },
    { name:"Melghat",      state:"Maharashtra",      district:"Melghat",      lat:21.42, lng:77.29, score:57, likelihood:3, impact:3, detail:"Malnutrition+fever combination" },
    { name:"Dungarpur",    state:"Rajasthan",        district:"Dungarpur",    lat:23.84, lng:73.72, score:50, likelihood:2, impact:3, detail:"Meningitis precaution active" },
    { name:"Pakur",        state:"Jharkhand",        district:"Pakur",        lat:24.63, lng:87.84, score:44, likelihood:2, impact:2, detail:"Cholera risk flag" },
    { name:"Dakshina Kn.", state:"Karnataka",        district:"Dakshina Kannada",lat:12.86, lng:75.74, score:28, likelihood:1, impact:2, detail:"Leptospirosis - 12 cases" },
    { name:"Prakasam",     state:"Andhra Pradesh",   district:"Prakasam",     lat:15.33, lng:79.57, score:42, likelihood:2, impact:2, detail:"Seasonal fever - managed" },
    { name:"Tirunelveli",  state:"Tamil Nadu",       district:"Tirunelveli",  lat:8.73,  lng:77.70, score:22, likelihood:1, impact:1, detail:"Controlled" },
    { name:"Surendranagar",state:"Gujarat",          district:"Surendranagar",lat:22.73, lng:71.64, score:35, likelihood:2, impact:1, detail:"Post-flood monitoring" },
  ],
  "maternal-child": [
    { name:"Sitapur",     state:"Uttar Pradesh",   district:"Sitapur",      lat:27.56, lng:80.68, score:85, likelihood:5, impact:5, detail:"18 high-risk pregnancies, 6 danger signs" },
    { name:"Balrampur-M", state:"Uttar Pradesh",   district:"Balrampur",    lat:27.43, lng:82.18, score:80, likelihood:5, impact:5, detail:"8 maternal deaths this month" },
    { name:"Sheohar",     state:"Bihar",           district:"Sheohar",      lat:26.52, lng:85.30, score:78, likelihood:5, impact:4, detail:"IMR elevated, 12 newborn danger cases" },
    { name:"Araria",      state:"Bihar",           district:"Araria",       lat:26.14, lng:87.47, score:74, likelihood:4, impact:4, detail:"Wasting 28%, stunting 42%" },
    { name:"Bijapur-M",   state:"Chhattisgarh",   district:"Bijapur",      lat:18.88, lng:80.81, score:72, likelihood:4, impact:4, detail:"No gynecologist within 50km" },
    { name:"Jalore",      state:"Rajasthan",       district:"Jalore",       lat:25.35, lng:72.62, score:68, likelihood:4, impact:4, detail:"Anaemia prevalent in pregnancies" },
    { name:"Mahbubnagar", state:"Telangana",       district:"Mahbubnagar",  lat:16.74, lng:77.99, score:65, likelihood:4, impact:3, detail:"21 maternal danger signs" },
    { name:"Sheopur",     state:"Madhya Pradesh",  district:"Sheopur",      lat:25.67, lng:76.70, score:63, likelihood:3, impact:3, detail:"SAM children flagged - 28" },
    { name:"Sidhi",       state:"Madhya Pradesh",  district:"Sidhi",        lat:24.41, lng:81.88, score:61, likelihood:3, impact:3, detail:"Institutional delivery only 55%" },
    { name:"Malkangiri",  state:"Odisha",          district:"Malkangiri",   lat:18.34, lng:81.90, score:60, likelihood:3, impact:3, detail:"Tribal maternal health gap" },
    { name:"Simdega",     state:"Jharkhand",       district:"Simdega",      lat:22.62, lng:84.51, score:55, likelihood:3, impact:3, detail:"Maternal mortality risk" },
    { name:"Vizianagaram",state:"Andhra Pradesh",  district:"Vizianagaram", lat:18.11, lng:83.40, score:58, likelihood:3, impact:3, detail:"Child stunting 31%" },
    { name:"Yadgir",      state:"Karnataka",       district:"Yadgir",       lat:16.77, lng:77.14, score:52, likelihood:3, impact:2, detail:"MMR above district avg" },
    { name:"Barpeta",     state:"Assam",           district:"Barpeta",      lat:26.32, lng:91.00, score:50, likelihood:2, impact:2, detail:"Teen pregnancy cases" },
    { name:"Birbhum",     state:"West Bengal",     district:"Birbhum",      lat:23.89, lng:87.53, score:44, likelihood:2, impact:2, detail:"ANC coverage only 62%" },
    { name:"Garo Hills",  state:"Meghalaya",       district:"Garo Hills",   lat:25.37, lng:90.62, score:40, likelihood:2, impact:2, detail:"Homebirth rate 38%" },
    { name:"Washim",      state:"Maharashtra",     district:"Washim",       lat:20.10, lng:77.14, score:35, likelihood:2, impact:2, detail:"ICDS coverage good" },
    { name:"Villupuram",  state:"Tamil Nadu",      district:"Villupuram",   lat:11.93, lng:79.49, score:25, likelihood:1, impact:2, detail:"Good institutional delivery" },
    { name:"Anand",       state:"Gujarat",         district:"Anand",        lat:22.55, lng:72.95, score:20, likelihood:1, impact:1, detail:"Strong ASHA network" },
    { name:"Idukki",      state:"Kerala",          district:"Idukki",       lat:9.92,  lng:76.97, score:15, likelihood:1, impact:1, detail:"Best maternal indicators" },
  ],
  "medicine-shortage": [
    { name:"Sagar PHC-1",  state:"Madhya Pradesh",  district:"Sagar",       lat:23.85, lng:78.72, score:90, likelihood:5, impact:5, detail:"ORS stock 40, demand 95 - CRITICAL" },
    { name:"Sagar PHC-2",  state:"Madhya Pradesh",  district:"Sagar",       lat:23.81, lng:78.79, score:88, likelihood:5, impact:5, detail:"Paracetamol 55/120 - CRITICAL" },
    { name:"Adilabad PHC", state:"Telangana",        district:"Adilabad",   lat:19.68, lng:78.52, score:80, likelihood:5, impact:4, detail:"ORS + Paracetamol both critical" },
    { name:"Barmer PHC",   state:"Rajasthan",        district:"Barmer",     lat:25.76, lng:71.40, score:78, likelihood:4, impact:4, detail:"BP medicine - only 12 days left" },
    { name:"Kurnool PHC",  state:"Andhra Pradesh",   district:"Kurnool",    lat:15.84, lng:78.05, score:72, likelihood:4, impact:4, detail:"Anti-hypertensive - 9 days stock" },
    { name:"Nandurbar PHC",state:"Maharashtra",      district:"Nandurbar",  lat:21.38, lng:74.25, score:70, likelihood:4, impact:4, detail:"Zinc + ORS - tribal PHC shortage" },
    { name:"Dhubri PHC",   state:"Assam",            district:"Dhubri",     lat:26.02, lng:89.98, score:62, likelihood:3, impact:3, detail:"Antimalarial + ORS - HIGH need" },
    { name:"Banda PHC",    state:"Uttar Pradesh",    district:"Banda",      lat:25.47, lng:80.33, score:65, likelihood:4, impact:3, detail:"Iron+Folic acid shortage" },
    { name:"Giridih PHC",  state:"Jharkhand",        district:"Giridih",    lat:24.20, lng:86.31, score:60, likelihood:3, impact:3, detail:"Diabetes medicine - MEDIUM risk" },
    { name:"Purulia PHC",  state:"West Bengal",      district:"Purulia",    lat:23.34, lng:86.37, score:58, likelihood:3, impact:3, detail:"Antimalarial - borderline stock" },
    { name:"Bishnupur PHC",state:"Manipur",          district:"Bishnupur",  lat:24.64, lng:93.78, score:50, likelihood:2, impact:2, detail:"Moderate - watch list" },
    { name:"Raichur PHC",  state:"Karnataka",        district:"Raichur",    lat:16.21, lng:77.37, score:42, likelihood:2, impact:2, detail:"Iron tablets - low" },
    { name:"Mewat PHC",    state:"Haryana",          district:"Mewat",      lat:28.06, lng:77.02, score:48, likelihood:2, impact:2, detail:"Insulin + BP meds - watch" },
    { name:"Dahod PHC",    state:"Gujarat",          district:"Dahod",      lat:22.84, lng:74.26, score:45, likelihood:2, impact:2, detail:"Seasonal adjustment needed" },
    { name:"Gaya PHC",     state:"Bihar",            district:"Gaya",       lat:24.80, lng:85.01, score:55, likelihood:3, impact:2, detail:"ORS stock depleted" },
    { name:"Wayanad PHC",  state:"Kerala",           district:"Wayanad",    lat:11.62, lng:76.09, score:28, likelihood:1, impact:1, detail:"Good supply chain" },
    { name:"Dharmapuri PHC",state:"Tamil Nadu",      district:"Dharmapuri", lat:12.14, lng:78.17, score:18, likelihood:1, impact:1, detail:"Recent district supply" },
    { name:"Mansa PHC",    state:"Punjab",           district:"Mansa",      lat:30.00, lng:75.40, score:22, likelihood:1, impact:1, detail:"Adequate coverage" },
    { name:"Kalahandi PHC",state:"Odisha",           district:"Kalahandi",  lat:19.92, lng:83.18, score:30, likelihood:2, impact:1, detail:"Normal levels" },
    { name:"Kanker PHC",   state:"Chhattisgarh",     district:"Kanker",     lat:20.28, lng:81.50, score:25, likelihood:1, impact:1, detail:"Recent replenishment" },
  ],
};

function scoreToHex(score: number): string {
  if (score >= 70) return "#dc2626";
  if (score >= 50) return "#ea580c";
  if (score >= 30) return "#d97706";
  return "#16a34a";
}
function scoreToLabel(score: number): string {
  if (score >= 70) return "Critical";
  if (score >= 50) return "High Risk";
  if (score >= 30) return "Watch";
  return "Normal";
}

const TT_STYLE = {
  background:"rgba(255,255,255,0.95)", backdropFilter:"blur(12px)",
  border:"1px solid rgba(255,255,255,0.6)", borderRadius:12, fontSize:11,
};
const BAND_C: Record<string,string> = { Critical:"#dc2626", "High Risk":"#ea580c", Watch:"#d97706", Normal:"#16a34a" };

function LeafletMap({ pts }: { pts: Pt[] }) {
  const [C, setC] = useState<{
    MapContainer: React.ComponentType<any>;
    TileLayer: React.ComponentType<any>;
    CircleMarker: React.ComponentType<any>;
    Popup: React.ComponentType<any>;
  } | null>(null);

  useEffect(() => {
    import("react-leaflet").then(m => setC({
      MapContainer: m.MapContainer, TileLayer: m.TileLayer,
      CircleMarker: m.CircleMarker, Popup: m.Popup,
    }));
    if (!document.querySelector("#leaflet-css")) {
      const l = document.createElement("link");
      l.id = "leaflet-css"; l.rel = "stylesheet";
      l.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(l);
    }
  }, []);

  if (!C) return <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Loading map...</div>;
  const { MapContainer, TileLayer, CircleMarker, Popup } = C;

  return (
    <MapContainer center={[22.5, 82.0]} zoom={5} style={{ height:"100%", width:"100%" }}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      {pts.map((p, i) => (
        <CircleMarker key={i} center={[p.lat, p.lng] as [number,number]}
          radius={Math.max(7, Math.round(p.score / 8))}
          pathOptions={{ color: scoreToHex(p.score), fillColor: scoreToHex(p.score), fillOpacity: 0.78, weight: 1.5 }}>
          <Popup>
            <div style={{ minWidth:210, fontFamily:"Inter,sans-serif" }}>
              <p style={{ fontWeight:700, fontSize:13, marginBottom:2 }}>{p.name}</p>
              <p style={{ fontSize:11, color:"#6b7280", marginBottom:6 }}>{p.district}, {p.state}</p>
              <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:6 }}>
                <span style={{ background:scoreToHex(p.score), color:"#fff", borderRadius:6, padding:"2px 8px", fontSize:10, fontWeight:700 }}>{scoreToLabel(p.score).toUpperCase()}</span>
                <span style={{ fontWeight:700, fontSize:15 }}>{p.score}<span style={{ fontSize:11, color:"#9ca3af", fontWeight:400 }}>/100</span></span>
              </div>
              <p style={{ fontSize:11, color:"#374151", lineHeight:1.6, marginBottom:6 }}>{p.detail}</p>
              <div style={{ fontSize:10, color:"#6b7280", borderTop:"1px solid #e5e7eb", paddingTop:6 }}>
                Likelihood: {p.likelihood}/5 &nbsp; Impact: {p.impact}/5
              </div>
            </div>
          </Popup>
        </CircleMarker>
      ))}
      <div style={{ position:"absolute", bottom:20, left:12, zIndex:1000, background:"rgba(255,255,255,0.94)", backdropFilter:"blur(8px)", borderRadius:12, padding:"10px 14px", boxShadow:"0 2px 16px rgba(0,0,0,0.12)" }}>
        {[["#dc2626","Critical (70-100)"],["#ea580c","High Risk (50-69)"],["#d97706","Watch (30-49)"],["#16a34a","Normal (0-29)"]].map(([c,l])=>(
          <div key={l} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
            <span style={{ height:10, width:10, borderRadius:"50%", background:c, display:"inline-block", flexShrink:0 }} />
            <span style={{ fontSize:11, color:"#374151", fontWeight:500 }}>{l}</span>
          </div>
        ))}
        <div style={{ fontSize:10, color:"#9ca3af", marginTop:4, borderTop:"1px solid #e5e7eb", paddingTop:4 }}>Circle size = risk intensity</div>
      </div>
    </MapContainer>
  );
}

const IMPACT_LABELS = ["Negligible\n(1)","Low\n(2)","Moderate\n(3)","Significant\n(4)","Catastrophic\n(5)"];
const LIKELIHOOD_LABELS = ["Improbable\n(1)","Remote\n(2)","Occasional\n(3)","Probable\n(4)","Frequent\n(5)"];

function matrixColor(impact: number, likelihood: number): string {
  const score = impact * likelihood;
  if (score >= 15) return "#dc2626";
  if (score >= 9)  return "#f97316";
  if (score >= 4)  return "#f59e0b";
  return "#22c55e";
}

function RiskMatrix({ pts }: { pts: Pt[] }) {
  const [hovered, setHovered] = useState<{ i:number; l:number } | null>(null);
  const counts: number[][] = Array.from({ length:5 }, ()=> new Array(5).fill(0));
  pts.forEach(p => {
    const i = Math.min(4, Math.max(0, p.impact - 1));
    const l = Math.min(4, Math.max(0, p.likelihood - 1));
    counts[i][l]++;
  });
  const hoveredPts = hovered ? pts.filter(p => p.impact === hovered.i + 1 && p.likelihood === hovered.l + 1) : [];

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-4">
        <div className="flex flex-col items-center justify-center shrink-0" style={{ writingMode:"vertical-rl", transform:"rotate(180deg)", fontSize:11, fontWeight:700, letterSpacing:2, color:"oklch(0.48 0.06 165)", textTransform:"uppercase", height:270 }}>
          Impact
        </div>
        <div className="flex-1">
          <div className="grid" style={{ gridTemplateColumns:"80px repeat(5, 1fr)", gap:3 }}>
            <div />
            {LIKELIHOOD_LABELS.map((l, li) => (
              <div key={li} className="text-center text-[10px] font-semibold text-muted-foreground leading-tight pb-1">
                {l.split("\n")[0]}<br /><span className="text-[9px] opacity-70">{l.split("\n")[1]}</span>
              </div>
            ))}
            {[4,3,2,1,0].map(impactIdx => (
              [
                <div key={`label-${impactIdx}`} className="flex items-center justify-end pr-2 text-[10px] font-semibold text-muted-foreground text-right leading-tight">
                  {IMPACT_LABELS[impactIdx].split("\n")[0]}<br /><span className="text-[9px] opacity-70">{IMPACT_LABELS[impactIdx].split("\n")[1]}</span>
                </div>,
                ...[0,1,2,3,4].map(likelIdx => {
                  const impact = impactIdx + 1;
                  const likelihood = likelIdx + 1;
                  const score = impact * likelihood;
                  const count = counts[impactIdx][likelIdx];
                  const isHov = hovered?.i === impactIdx && hovered?.l === likelIdx;
                  return (
                    <div key={`${impactIdx}-${likelIdx}`}
                      onMouseEnter={() => setHovered({ i:impactIdx, l:likelIdx })}
                      onMouseLeave={() => setHovered(null)}
                      className="relative flex flex-col items-center justify-center rounded-xl cursor-pointer transition-all"
                      style={{ height:52, background: matrixColor(impact, likelihood), outline: isHov ? "2px solid rgba(255,255,255,0.8)" : "none", transform: isHov ? "scale(1.06)" : "scale(1)", boxShadow: isHov ? "0 4px 16px rgba(0,0,0,0.2)" : "none" }}>
                      <span style={{ color:"#fff", fontWeight:800, fontSize:16 }}>{score}</span>
                      {count > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] font-black shadow" style={{ color: matrixColor(impact, likelihood) }}>
                          {count}
                        </span>
                      )}
                    </div>
                  );
                })
              ]
            ))}
          </div>
          <div className="text-center text-[11px] font-bold uppercase tracking-widest text-muted-foreground mt-3">Likelihood</div>
        </div>
      </div>
      {hovered && hoveredPts.length > 0 && (
        <div className="glass-card rounded-2xl p-4 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Impact {hovered.i+1} x Likelihood {hovered.l+1} — Risk Score {(hovered.i+1)*(hovered.l+1)}
          </p>
          <div className="space-y-1.5">
            {hoveredPts.map((p,i) => (
              <div key={i} className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-foreground">{p.name}</span>
                  <span className="text-muted-foreground ml-2">{p.district}, {p.state}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold" style={{ color: scoreToHex(p.score) }}>{p.score}</span>
                  <span className="rounded-md px-1.5 py-0.5 text-white text-[9px] font-bold" style={{ background: scoreToHex(p.score) }}>{scoreToLabel(p.score).toUpperCase()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-3 text-[11px]">
        {[["#dc2626","Critical (15-25)"],["#f97316","High (9-14)"],["#f59e0b","Medium (4-8)"],["#22c55e","Low (1-3)"]].map(([c,l])=>(
          <div key={l} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-md shrink-0" style={{ background:c }} />
            <span className="text-muted-foreground">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HeatMapPage() {
  const [layer, setLayer] = useState<LayerId>("readiness");
  const pts = DATA[layer];

  const bands = { Critical:0, "High Risk":0, Watch:0, Normal:0 };
  pts.forEach(p => { bands[scoreToLabel(p.score) as keyof typeof bands]++; });
  const chartData = Object.entries(bands).map(([name, value]) => ({ name, value }));

  const byState: Record<string,{ total:number; count:number }> = {};
  pts.forEach(p => {
    if (!byState[p.state]) byState[p.state] = { total:0, count:0 };
    byState[p.state].total += p.score;
    byState[p.state].count++;
  });
  const stateData = Object.entries(byState)
    .map(([state, { total, count }]) => ({ state, avg: Math.round(total/count) }))
    .sort((a,b) => b.avg - a.avg).slice(0,12);

  const top5 = [...pts].sort((a,b) => b.score - a.score).slice(0,5);

  return (
    <div className="space-y-5 animate-slide-up">
      <div>
        <div className="flex items-center gap-2.5 mb-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15">
            <Map className="h-4 w-4 text-sky-600" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Health Heat Map</h1>
        </div>
        <p className="text-sm text-muted-foreground">Geographic health risk distribution across Indian districts</p>
      </div>

      <div className="glass rounded-2xl p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Select Layer</p>
        <div className="flex flex-wrap gap-2">
          {LAYERS.map(l => (
            <button key={l.id} onClick={() => setLayer(l.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-all ${layer===l.id ? "bg-jeevan text-green-900 border-transparent shadow-[var(--shadow-glow-sm)]" : "glass-card text-muted-foreground border-white/50 hover:text-foreground"}`}>
              {l.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{LAYERS.find(l=>l.id===layer)?.desc}</p>
      </div>

      <div className="relative rounded-2xl overflow-hidden glass" style={{ height:520 }}>
        <LeafletMap pts={pts} />
      </div>
      <p className="text-xs text-muted-foreground">{pts.length} locations — click any marker for details</p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Object.entries(bands).map(([band, count]) => (
          <div key={band} className="glass-card rounded-2xl p-4 text-center">
            <div className="text-2xl font-bold" style={{ color: BAND_C[band] }}>{count}</div>
            <div className="text-xs text-muted-foreground font-medium mt-0.5">{band}</div>
          </div>
        ))}
      </div>

      <div className="glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-foreground mb-1">Risk Matrix — Impact x Likelihood</h2>
        <p className="text-xs text-muted-foreground mb-4">Composite risk score per cell. Badges show how many locations fall in each cell. Hover to see details.</p>
        <RiskMatrix pts={pts} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Risk Distribution</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
              <XAxis dataKey="name" tick={{ fontSize:11, fill:"oklch(0.48 0.06 165)" }} />
              <YAxis tick={{ fontSize:10, fill:"oklch(0.48 0.06 165)" }} />
              <Tooltip contentStyle={TT_STYLE} />
              <Bar dataKey="value" name="Areas" radius={[6,6,0,0]}>
                {chartData.map(e => <Cell key={e.name} fill={BAND_C[e.name]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="glass rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Average Risk Score by State</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stateData} layout="vertical" margin={{ top:5, right:20, left:100, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
              <XAxis type="number" domain={[0,100]} tick={{ fontSize:9 }} />
              <YAxis dataKey="state" type="category" tick={{ fontSize:9, fill:"oklch(0.48 0.06 165)" }} width={98} />
              <Tooltip contentStyle={TT_STYLE} />
              <Bar dataKey="avg" name="Avg Score" radius={[0,4,4,0]}>
                {stateData.map(d => <Cell key={d.state} fill={scoreToHex(d.avg)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-foreground mb-4">Top Priority Areas</h2>
        <div className="space-y-2">
          {top5.map((p,i) => (
            <div key={i} className="glass-card rounded-2xl px-4 py-3 flex items-center gap-4 flex-wrap">
              <span className="text-xs font-black text-muted-foreground w-5 shrink-0">#{i+1}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-foreground text-sm">{p.name}</span>
                  <span className="text-xs text-muted-foreground">{p.district}, {p.state}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{p.detail}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-lg font-bold" style={{ color: scoreToHex(p.score) }}>{p.score}</span>
                <span className="text-xs text-muted-foreground">/100</span>
                <span className="text-[10px] font-bold rounded-lg px-2 py-1 text-white" style={{ background: scoreToHex(p.score) }}>{scoreToLabel(p.score).toUpperCase()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gemini AI Insights — per-area improvement recommendations */}
      <GeminiInsightsPanel points={pts} layer={layer} />
    </div>
  );
}
