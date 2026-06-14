import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AlertTriangle, Activity, Ambulance, ArrowRight, FlaskConical, MapPin, Phone, ShieldAlert, Stethoscope, TrendingUp, X, Clock, Building2, Zap, Info } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell } from "recharts";
import { getDashboard, getTrends, getMedicineDemand, getAmbulancePressure, getDoctorShortage, getReadinessScore, type DashboardSummary, type TopAlert, type MedicineItem, type AmbulanceItem, type DoctorShortageItem, type ReadinessItem } from "@/lib/govt-api";

export const Route = createFileRoute("/government/dashboard")({ head: () => ({ meta: [{ title: "Overview" }] }), component: GovDashboard });

type PK = "calls"|"villages"|"readiness"|"medicine"|"ambulance"|"doctors"|"trend"|"medchart"|"alert";
const SB:Record<string,string> = { RED:"bg-red-100/80 text-red-700 border-red-300/60", ORANGE:"bg-orange-100/80 text-orange-700 border-orange-300/60", YELLOW:"bg-amber-100/80 text-amber-700 border-amber-300/60", GREEN:"bg-green-100/80 text-green-700border-green-300/60" };
const SBRD:Record<string,string> = { RED:"border-red-300/50", ORANGE:"border-orange-300/50", YELLOW:"border-amber-300/50", GREEN:"border-green-300/50" };
const RH:Record<string,string> = { CRITICAL:"#ef4444", HIGH_RISK:"#f97316", WATCH:"#f59e0b", STABLE:"#2eaf7a", HIGH:"#f97316", MEDIUM:"#f59e0b", LOW:"#2eaf7a" };
const TT = { background:"oklch(1 0 0 / 85%)", backdropFilter:"blur(12px)", border:"1px solid oklch(1 0 0 / 60%)", borderRadius:12, fontSize:11 };
const LC = ["#2eaf7a","#0ea5e9","#f59e0b","#10b981","#ef4444","#ec4899"];
const SKIP = ["id","villageId","phcId","date","status","isDemo","createdAt","updatedAt","diseasePressureScore","medicineShortageScore","ambulancePressureScore","doctorShortageScore","readinessScore","emergencyCalls"];

function Badge({ s }: { s?: string }) {
  const u = (s??"").toUpperCase();
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${SB[u]??"bg-white/40 text-muted-foreground border-white/50"}`}>{s??"—"}</span>;
}
function Sk({ h }: { h: string }) { return <div className={`rounded-2xl glass-card animate-pulse ${h}`} />; }

function Modal({ title, close, children, wide }: { title:string; close:()=>void; children:React.ReactNode; wide?:boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={close}>
      <div className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
      <div className={`relative glass-strong rounded-3xl border border-white/50 shadow-[var(--shadow-glass)] w-full ${wide?"max-w-2xl":"max-w-md"} max-h-[85vh] flex flex-col animate-slide-up`} onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-white/30 shrink-0">
          <h3 className="font-bold text-foreground text-base">{title}</h3>
          <button onClick={close} className="rounded-xl glass-card p-1.5 text-muted-foreground hover:text-foreground transition"><X className="h-4 w-4" /></button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-3">{children}</div>
      </div>
    </div>
  );
}

function DR({ I, label, val, hi, ic }: { I:React.ComponentType<{className?:string}>; label:string; val:string; hi?:boolean; ic?:string }) {
  return (
    <div className="glass-card rounded-xl px-3 py-2.5 flex items-start gap-2.5">
      <I className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${ic??"text-muted-foreground"}`} />
      <div className="min-w-0">
        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className={`text-xs mt-0.5 leading-relaxed ${hi?"text-primary font-medium":"text-foreground/80"}`}>{val}</p>
      </div>
    </div>
  );
}

function CallsP({ cond }: { cond: Array<{condition?:string;conditionCategory?:string;count:number}> }) {
  const lk = cond[0]?.condition!==undefined?"condition":"conditionCategory";
  return (<>
    <p className="text-sm text-muted-foreground">Calls broken down by health condition across all districts.</p>
    <div className="glass-card rounded-2xl p-3">
      {cond.length>0 ? (
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={cond} margin={{top:5,right:5,left:-25,bottom:20}}>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" />
            <XAxis dataKey={lk} tick={{fontSize:9}} angle={-20} textAnchor="end" />
            <YAxis tick={{fontSize:9}} /><Tooltip contentStyle={TT} />
            <Bar dataKey="count" name="Calls" radius={[4,4,0,0]}>{cond.map((_,i)=><Cell key={i} fill={LC[i%LC.length]} />)}</Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : <Sk h="h-40" />}
    </div>
  </>);
}

function VillP({ items }: { items: ReadinessItem[] }) {
  const high = items.filter(r=>["CRITICAL","HIGH_RISK"].includes((r.status as string??"").toUpperCase()));
  return (<>
    <p className="text-sm text-muted-foreground">Villages classified HIGH_RISK or CRITICAL requiring immediate attention.</p>
    {high.length>0 ? high.map((r,i)=>{
      const sc=(r.readinessScore??r.score??0) as number;
      const s=(r.status as string??"").toUpperCase();
      return (<div key={r.id??i} className="glass-card rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground text-sm">{r.areaName??r.villageName}</span>
          <span className="text-[10px] font-bold uppercase rounded-full border px-2 py-0.5" style={{color:RH[s]??"#2eaf7a",borderColor:RH[s]??"#2eaf7a"}}>{r.status}</span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/30 overflow-hidden"><div className="h-full rounded-full" style={{width:`${sc}%`,background:RH[s]??"#2eaf7a"}} /></div>
        <p className="text-[11px] text-muted-foreground">Score: <strong className="text-foreground">{sc}/100</strong></p>
        {r.suggestedAction&&<p className="text-[11px] text-primary">? {r.suggestedAction as string}</p>}
      </div>);
    }) : <p className="text-sm text-muted-foreground">No high-risk villages detected.</p>}
  </>);
}

function RdyP({ items }: { items: ReadinessItem[] }) {
  const crit = items.filter(r=>(r.status as string??"").toUpperCase()==="CRITICAL");
  const donut = [{name:"Critical",value:items.filter(r=>(r.status as string??"").toUpperCase()==="CRITICAL").length},{name:"High Risk",value:items.filter(r=>(r.status as string??"").toUpperCase()==="HIGH_RISK").length},{name:"Watch",value:items.filter(r=>(r.status as string??"").toUpperCase()==="WATCH").length},{name:"Stable",value:items.filter(r=>(r.status as string??"").toUpperCase()==="STABLE").length}].filter(d=>d.value>0);
  const PC=["#ef4444","#f97316","#f59e0b","#2eaf7a"];
  return (<>
    <p className="text-sm text-muted-foreground">Zones with score above 75 need urgent government action.</p>
    {donut.length>0&&<ResponsiveContainer width="100%" height={160}><PieChart><Pie data={donut} cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={3} dataKey="value">{donut.map((_,i)=><Cell key={i} fill={PC[i%PC.length]} />)}</Pie><Tooltip contentStyle={TT} /><Legend wrapperStyle={{fontSize:11}} /></PieChart></ResponsiveContainer>}
    {crit.map((r,i)=>{const sc=(r.readinessScore??r.score??0) as number;return(<div key={r.id??i} className="glass-card rounded-xl p-3 flex items-center justify-between gap-3"><span className="text-sm font-semibold text-foreground">{r.areaName??r.villageName}</span><div className="shrink-0 text-right"><span className="text-lg font-bold text-red-600">{sc}</span><span className="text-xs text-muted-foreground">/100</span></div></div>);})}
    {crit.length===0&&<p className="text-sm text-muted-foreground">No critical zones detected.</p>}
  </>);
}

function MedP({ items }: { items: MedicineItem[] }) {
  const sh=items.filter(m=>m.shortageRisk==="HIGH"||m.shortageRisk==="MEDIUM");
  return (<>
    <p className="text-sm text-muted-foreground">PHCs where stock may not cover 72-hour demand.</p>
    {sh.map((m,i)=>{const stock=m.currentStock??0;const dem=(m.predictedDemand72h??m.predictedDemand??0) as number;const pct=dem>0?Math.min(100,Math.round((stock/dem)*100)):100;const isS=stock<dem;return(<div key={m.id??i} className="glass-card rounded-2xl p-4 space-y-2"><div className="flex items-center justify-between"><span className="font-semibold text-foreground text-sm">{m.medicineName??m.name}</span><span className={`text-[10px] font-bold uppercase rounded-full border px-2 py-0.5 ${isS?"text-red-600 border-red-300/60":"text-amber-600 border-amber-300/60"}`}>{m.shortageRisk}</span></div><p className="text-xs text-muted-foreground">{m.phcName??"—"}</p><div className="h-2 w-full rounded-full bg-white/30 overflow-hidden"><div className="h-full rounded-full" style={{width:`${pct}%`,background:isS?"#ef4444":"#f59e0b"}} /></div><div className="flex justify-between text-[11px] text-muted-foreground"><span>Stock: <strong className="text-foreground">{stock}</strong></span><span>Demand 72h: <strong className={isS?"text-red-600":"text-foreground"}>{dem}</strong></span></div></div>);})}
    {sh.length===0&&<p className="text-sm text-muted-foreground">All medicine stocks are adequate.</p>}
  </>);
}

function AmbP({ items }: { items: AmbulanceItem[] }) {
  const high=items.filter(a=>["CRITICAL","HIGH"].includes((a.pressureRisk as string??"").toUpperCase()));
  return (<>
    <p className="text-sm text-muted-foreground">Emergency calls vs ambulance capacity by area.</p>
    {high.map((a,i)=>{const calls=(a.emergencyCalls7d??a.emergencyCalls??0) as number;const avail=a.availableAmbulances??0;const risk=(a.pressureRisk as string??"").toUpperCase();return(<div key={a.id??i} className="glass-card rounded-2xl p-4 space-y-2"><div className="flex items-center justify-between"><span className="font-semibold text-foreground text-sm">{a.areaName??a.villageName}</span><span className={`text-[10px] font-bold uppercase rounded-full border px-2 py-0.5 ${risk==="CRITICAL"?"text-red-600 border-red-300/60":"text-orange-600 border-orange-300/60"}`}>{a.pressureRisk}</span></div><div className="grid grid-cols-3 gap-2 text-center"><div className="glass rounded-xl py-2"><p className="text-lg font-bold text-foreground">{calls}</p><p className="text-[10px] text-muted-foreground">Calls (7d)</p></div><div className="glass rounded-xl py-2"><p className="text-lg font-bold text-foreground">{avail}</p><p className="text-[10px] text-muted-foreground">Ambulances</p></div><div className="glass rounded-xl py-2"><p className="text-lg font-bold text-red-600">{avail>0?(calls/avail).toFixed(1):calls}:1</p><p className="text-[10px] text-muted-foreground">Ratio</p></div></div></div>);})}
    {high.length===0&&<p className="text-sm text-muted-foreground">Ambulance coverage is adequate.</p>}
  </>);
}

function DocP({ items }: { items: DoctorShortageItem[] }) {
  const high=items.filter(d=>["HIGH","MEDIUM"].includes((d.shortageRisk as string??"").toUpperCase()));
  return (<>
    <p className="text-sm text-muted-foreground">PHCs with limited specialist coverage and high referral distance.</p>
    {high.map((d,i)=>{const risk=(d.shortageRisk as string??"").toUpperCase();return(<div key={d.id??i} className="glass-card rounded-2xl p-4 space-y-2"><div className="flex items-center justify-between"><span className="font-semibold text-foreground text-sm">{d.areaName??"—"}</span><span className={`text-[10px] font-bold uppercase rounded-full border px-2 py-0.5 ${risk==="HIGH"?"text-red-600 border-red-300/60":"text-amber-600 border-amber-300/60"}`}>{d.shortageRisk}</span></div><p className="text-xs text-muted-foreground">{d.doctorType??d.specialistType??"—"}</p><div className="grid grid-cols-2 gap-2 text-center"><div className="glass rounded-xl py-2"><p className="text-lg font-bold text-foreground">{d.availableCount??d.availableDoctors??0}</p><p className="text-[10px] text-muted-foreground">Available</p></div><div className="glass rounded-xl py-2"><p className="text-lg font-bold text-orange-600">{d.nearestSpecialistKm??"—"} km</p><p className="text-[10px] text-muted-foreground">Nearest</p></div></div></div>);})}
    {high.length===0&&<p className="text-sm text-muted-foreground">Doctor coverage is adequate.</p>}
  </>);
}

function AlrtP({ a }: { a: TopAlert }) {
  return (<>
    <div className="flex items-center gap-2 flex-wrap"><Badge s={a.severity as string} />{a.alertType&&<span className="text-xs text-muted-foreground">{a.alertType as string}</span>}</div>
    {a.summary&&<p className="text-sm text-foreground/90 leading-relaxed glass-card rounded-xl px-3 py-2">{a.summary as string}</p>}
    {a.reason&&<DR I={AlertTriangle} label="Reason" val={a.reason as string} ic="text-orange-500" />}
    {a.predictedImpact&&<DR I={Zap} label="Predicted Impact" val={a.predictedImpact as string} ic="text-red-500" />}
    {a.suggestedAction&&<DR I={Activity} label="Suggested Action" val={a.suggestedAction as string} ic="text-primary" hi />}
    {a.timeline&&<DR I={Clock} label="Timeline" val={a.timeline as string} ic="text-amber-500" />}
    {a.responsibleUnit&&<DR I={Building2} label="Responsible Unit" val={a.responsibleUnit as string} ic="text-teal-500" />}
  </>);
}

function TrendP({ td }: { td: Record<string,string|number|undefined>[] }) {
  const keys=td.length>0?Object.keys(td[0]).filter(k=>!SKIP.includes(k)):[];
  return (<>
    <p className="text-sm text-muted-foreground">14-day disease call trend across all condition categories.</p>
    {td.length>0?(<ResponsiveContainer width="100%" height={240}><LineChart data={td} margin={{top:5,right:5,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" /><XAxis dataKey="date" tick={{fontSize:9}} /><YAxis tick={{fontSize:9}} /><Tooltip contentStyle={TT} /><Legend wrapperStyle={{fontSize:10}} />{keys.slice(0,6).map((k,i)=><Line key={k} type="monotone" dataKey={k} stroke={LC[i%LC.length]} strokeWidth={2} dot={false} />)}</LineChart></ResponsiveContainer>):<Sk h="h-48" />}
  </>);
}

function MedChP({ items }: { items: MedicineItem[] }) {
  const mnk=items[0]?.medicineName!==undefined?"medicineName":"name";
  const sh=items.filter(m=>m.currentStock<((m.predictedDemand72h??m.predictedDemand??0) as number));
  return (<>
    <p className="text-sm text-muted-foreground">Current stock vs predicted 72-hour demand across all PHCs.</p>
    {items.length>0?(<ResponsiveContainer width="100%" height={220}><BarChart data={items} margin={{top:5,right:5,left:-20,bottom:20}}><CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" /><XAxis dataKey={mnk} tick={{fontSize:9}} angle={-20} textAnchor="end" /><YAxis tick={{fontSize:9}} /><Tooltip contentStyle={TT} /><Legend wrapperStyle={{fontSize:10}} /><Bar dataKey="currentStock" name="Stock" fill="#2eaf7a" radius={[4,4,0,0]} /><Bar dataKey="predictedDemand72h" name="Demand 72h" fill="#f59e0b" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer>):<Sk h="h-48" />}
    {sh.map((m,i)=><div key={i} className="flex items-center justify-between glass-card rounded-xl px-3 py-2 text-xs"><span className="font-medium text-foreground">{m.medicineName??m.name} — {m.phcName}</span><span className="text-red-600 font-bold">Shortage</span></div>)}
  </>);
}

const CARDS=[
  {key:"totalMockCalls",label:"Total Health Calls",I:Phone,color:"text-primary",bg:"bg-primary/10",pk:"calls" as PK},
  {key:"highRiskVillages",label:"High-Risk Villages",I:MapPin,color:"text-red-600",bg:"bg-red-500/10",pk:"villages" as PK},
  {key:"criticalReadinessZones",label:"Critical Readiness Zones",I:ShieldAlert,color:"text-orange-600",bg:"bg-orange-500/10",pk:"readiness" as PK},
  {key:"medicineShortageAlerts",label:"Medicine Shortages",I:FlaskConical,color:"text-amber-600",bg:"bg-amber-500/10",pk:"medicine" as PK},
  {key:"ambulancePressureAlerts",label:"Ambulance Pressure",I:Ambulance,color:"text-sky-600",bg:"bg-sky-500/10",pk:"ambulance" as PK},
  {key:"doctorShortageAlerts",label:"Doctor Shortages",I:Stethoscope,color:"text-teal-600",bg:"bg-teal-500/10",pk:"doctors" as PK},
] as const;

function Cards({ s, open }: { s:DashboardSummary; open:(p:PK)=>void }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {CARDS.map(({key,label,I,color,bg,pk})=>(
        <button key={key} onClick={()=>open(pk)} className="glass-card rounded-2xl p-4 flex flex-col gap-2 group hover:scale-[1.03] hover:shadow-[var(--shadow-glow-sm)] transition-all active:scale-[0.97] text-left">
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${bg}`}><I className={`h-4 w-4 ${color}`} /></div>
          <p className="text-2xl font-bold text-foreground">{s[key]??0}</p>
          <p className="text-[11px] text-muted-foreground font-medium leading-tight">{label}</p>
          <p className={`text-[10px] font-semibold ${color} opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5`}><Info className="h-2.5 w-2.5" /> Details</p>
        </button>
      ))}
    </div>
  );
}

function AlrtCard({ a, onClick }: { a:TopAlert; onClick:()=>void }) {
  const sev=(a.severity as string??"").toUpperCase();
  return (
    <button onClick={onClick} className={`w-full text-left glass-card rounded-2xl border p-4 flex flex-col gap-2 hover:scale-[1.02] transition-all active:scale-[0.98] ${SBRD[sev]??"border-white/30"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground truncate">{a.areaName??"Unknown Area"}</span>
        <Badge s={a.severity as string} />
      </div>
      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{a.summary??"—"}</p>
      {a.suggestedAction&&<p className="text-xs text-primary font-medium truncate">? {a.suggestedAction as string}</p>}
    </button>
  );
}

function GovDashboard() {
  const [pk,setPk]=useState<PK|null>(null);
  const [sa,setSa]=useState<TopAlert|null>(null);
  const dash=useQuery({queryKey:["govt-dashboard"],queryFn:getDashboard,retry:1});
  const tr=useQuery({queryKey:["govt-trends"],queryFn:getTrends,retry:1});
  const med=useQuery({queryKey:["govt-medicine"],queryFn:getMedicineDemand,retry:1});
  const amb=useQuery({queryKey:["govt-ambulance"],queryFn:getAmbulancePressure,retry:1});
  const doc=useQuery({queryKey:["govt-doctor"],queryFn:getDoctorShortage,retry:1});
  const rdy=useQuery({queryKey:["govt-readiness"],queryFn:getReadinessScore,retry:1});
  const sum=dash.data?.summary;
  const alerts=dash.data?.topAlerts??[];
  const td=tr.data?.diseaseTrends??[];
  const cd=tr.data?.conditionDistribution??[];
  const mi=med.data?.items??[];
  const ri=rdy.data?.items??[];
  const ai=amb.data?.items??[];
  const di=doc.data?.items??[];
  const mnk=mi[0]?.medicineName!==undefined?"medicineName":"name";
  const tk=td.length>0?Object.keys(td[0]).filter(k=>!SKIP.includes(k)):[];
  const T:Record<PK,string>={calls:"Total Health Calls",villages:"High-Risk Villages",readiness:"Critical Readiness Zones",medicine:"Medicine Shortage Detail",ambulance:"Ambulance Pressure Detail",doctors:"Doctor Shortage Detail",trend:"Disease Trend Detail",medchart:"Medicine Demand Detail",alert:sa?.areaName??"Alert Detail"};
  const close=()=>{setPk(null);setSa(null);};
  return (<>
    {pk&&pk!=="alert"&&(
      <Modal title={T[pk]} close={close} wide={["calls","trend","medchart"].includes(pk)}>
        {pk==="calls"&&<CallsP cond={cd} />}
        {pk==="villages"&&<VillP items={ri} />}
        {pk==="readiness"&&<RdyP items={ri} />}
        {pk==="medicine"&&<MedP items={mi} />}
        {pk==="ambulance"&&<AmbP items={ai} />}
        {pk==="doctors"&&<DocP items={di} />}
        {pk==="trend"&&<TrendP td={td} />}
        {pk==="medchart"&&<MedChP items={mi} />}
      </Modal>
    )}
    {pk==="alert"&&sa&&<Modal title={sa.areaName??"Alert Detail"} close={close}><AlrtP a={sa} /></Modal>}
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Government Health Intelligence</h1>
          <p className="text-sm text-muted-foreground mt-1">Population-level health signals across districts</p>
        </div>
        <Link to="/government/heatmap" className="inline-flex items-center gap-2 rounded-2xl bg-jeevan px-4 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] hover:scale-[1.02] transition">
          <Activity className="h-4 w-4" /> View Heat Map
        </Link>
      </div>
      {dash.isLoading?(<div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{Array.from({length:6}).map((_,i)=><Sk key={i} h="h-28" />)}</div>):sum?<Cards s={sum} open={setPk} />:null}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <button onClick={()=>setPk("trend")} className="lg:col-span-2 glass rounded-2xl p-5 text-left group hover:shadow-[var(--shadow-glow-sm)] transition-all">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /><span className="font-semibold text-foreground text-sm">Disease Trend — Last 7 Days</span></div>
            <span className="text-[10px] text-muted-foreground/60 group-hover:text-primary transition flex items-center gap-0.5"><Info className="h-3 w-3" /> Expand</span>
          </div>
          {tr.isLoading?<Sk h="h-52" />:td.length>0?(
            <ResponsiveContainer width="100%" height={220}><LineChart data={td} margin={{top:5,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" /><XAxis dataKey="date" tick={{fontSize:10,fill:"oklch(0.48 0.06 165)"}} /><YAxis tick={{fontSize:10,fill:"oklch(0.48 0.06 165)"}} /><Tooltip contentStyle={TT} /><Legend wrapperStyle={{fontSize:11}} />{tk.slice(0,5).map((k,i)=><Line key={k} type="monotone" dataKey={k} stroke={LC[i%LC.length]} strokeWidth={2} dot={false} />)}</LineChart></ResponsiveContainer>
          ):<div className="h-52 flex items-center justify-center text-sm text-muted-foreground">No trend data</div>}
        </button>
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4"><AlertTriangle className="h-4 w-4 text-red-500" /><span className="font-semibold text-foreground text-sm">Top Alerts</span></div>
          {dash.isLoading?(<div className="space-y-2">{[1,2,3].map(i=><Sk key={i} h="h-20" />)}</div>):alerts.length>0?(
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">{alerts.map((a,i)=><AlrtCard key={a.id??i} a={a} onClick={()=>{setSa(a);setPk("alert");}} />)}</div>
          ):<p className="text-sm text-muted-foreground">No alerts at this time.</p>}
          <Link to="/government/alerts" className="mt-3 flex items-center gap-1 text-xs text-primary font-medium hover:underline">View all alerts <ArrowRight className="h-3 w-3" /></Link>
        </div>
      </div>
      <button onClick={()=>setPk("medchart")} className="w-full glass rounded-2xl p-5 text-left group hover:shadow-[var(--shadow-glow-sm)] transition-all">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2"><FlaskConical className="h-4 w-4 text-amber-600" /><span className="font-semibold text-foreground text-sm">Medicine Stock vs Predicted Demand</span></div>
          <span className="text-[10px] text-muted-foreground/60 group-hover:text-primary transition flex items-center gap-0.5"><Info className="h-3 w-3" /> Expand</span>
        </div>
        {med.isLoading?<Sk h="h-52" />:mi.length>0?(
          <ResponsiveContainer width="100%" height={220}><BarChart data={mi} margin={{top:5,right:10,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.08 165 / 15%)" /><XAxis dataKey={mnk} tick={{fontSize:10,fill:"oklch(0.48 0.06 165)"}} /><YAxis tick={{fontSize:10,fill:"oklch(0.48 0.06 165)"}} /><Tooltip contentStyle={TT} /><Legend wrapperStyle={{fontSize:11}} /><Bar dataKey="currentStock" name="Current Stock" fill="#2eaf7a" radius={[4,4,0,0]} /><Bar dataKey="predictedDemand72h" name="Predicted Demand 72h" fill="#f59e0b" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer>
        ):<div className="h-52 flex items-center justify-center text-sm text-muted-foreground">No medicine data</div>}
      </button>
      <div className="glass rounded-3xl p-7 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-300/20 via-teal-200/10 to-transparent pointer-events-none" aria-hidden="true" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Core Mission</p>
          <p className="font-display text-xl md:text-2xl italic text-foreground/90 leading-relaxed max-w-3xl">"Our system does not only detect where disease is rising. It predicts whether the local healthcare system is ready to handle that rise."</p>
        </div>
      </div>
    </div>
  </>);
}
