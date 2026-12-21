import { Link } from "react-router";
import {
  ArrowRight, ArrowUpRight, BookOpen, CircuitBoard, Droplets, FileCode2, ImageUp,
  LockKeyhole, PackageOpen, ScanLine, ShieldAlert, TriangleAlert,
} from "lucide-react";

import { RULE_COUNT } from "../lib/rules";
import { getSample } from "../lib/samples";

const EXAMPLES = [
  { id: "motor", icon: CircuitBoard, title: "Motor starter", text: "Trace a seal-in circuit and test the overload reset." },
  { id: "conveyor", icon: PackageOpen, title: "Conveyor line", text: "Check a start delay, jam timer and carton counter." },
  { id: "pump", icon: Droplets, title: "Pump control", text: "Follow level setpoints, alarms and run time." },
];

function DemoDiagram() {
  return (
    <figure className="min-w-0 rounded-2xl border border-slate-700 bg-slate-900 overflow-hidden shadow-xl">
      <figcaption className="flex gap-2 items-center justify-between px-4 py-3 border-b border-slate-700/70">
        <span className="flex items-center gap-2 font-semibold text-sm"><ScanLine size={17} className="text-cyan-300" aria-hidden /> Motor control</span>
        <span className="font-mono text-xs text-slate-400">DEMO · 2 / 8 RUNGS</span>
      </figcaption>
      <div className="logic-grid px-2 py-4">
        <svg viewBox="0 0 480 213" className="w-full" role="img" aria-label="Rungs 0 and 4 both write to MOTOR_OUT. Rung 4 overwrites rung 0.">
          <g fill="none" stroke="#67d7ec" strokeWidth="2" strokeLinejoin="round">
            <path d="M52 14V197M455 14V197" strokeWidth="3" />
            <path d="M52 53H126 M142 53H248 M264 53H380 M404 53H455 M80 53V109H126 M142 109H192V53 M52 171H126 M142 171H380 M404 171H455" />
            <path d="M126 40v26 M142 40v26 M126 96v26 M142 96v26 M248 40v26 M264 40v26 M246 64l20-22 M126 158v26 M142 158v26" strokeWidth="3" />
            <g stroke="#fb7185" strokeWidth="2.7">
              <path d="M386 40q-13 13 0 26 M398 40q13 13 0 26 M386 158q-13 13 0 26 M398 158q13 13 0 26" />
              <path d="M392 79V130" strokeWidth="1.5" strokeDasharray="4 4" />
              {[19, 137].map((y) => <rect key={y} x="339" y={y} width="106" height="56" rx="6" fill="#f43f5e" fillOpacity=".08" strokeWidth="1.25" />)}
            </g>
          </g>
          <g fill="#67d7ec">{[80, 192].map((x) => <circle key={x} cx={x} cy={53} r={4} />)}</g>
          <g fontFamily="Fira Code, monospace" fontSize="13" textAnchor="middle" fill="#e2e8f0">
            <text x="25" y="58" fill="#94a3b8">0000</text><text x="25" y="176" fill="#94a3b8">0004</text>
            <text x="134" y="31">START_PB</text><text x="134" y="88">MOTOR_OUT</text>
            <text x="256" y="31">STOP_PB</text><text x="134" y="149">REMOTE_START</text>
            <text x="392" y="34" fill="#fda4af">MOTOR_OUT</text><text x="392" y="152" fill="#fda4af">MOTOR_OUT</text>
          </g>
        </svg>
      </div>
      <Link to="/analyzer?sample=faulty-demo&tab=faults" className="group flex items-center gap-3 p-4 border-t border-rose-400/20 bg-rose-400/5 hover:bg-rose-400/10">
        <TriangleAlert className="shrink-0 text-rose-300" size={20} aria-hidden />
        <span className="grow">
          <strong className="block text-sm text-rose-200">Duplicate output</strong>
          <span className="text-xs text-slate-300">Rung 4 overwrites MOTOR_OUT from rung 0.</span>
        </span>
        <ArrowUpRight className="text-rose-200 shrink-0" size={17} aria-hidden />
      </Link>
    </figure>
  );
}

export function Home() {
  return (
    <div className="max-w-[1360px] mx-auto px-5 sm:px-9 xl:px-14">
      <section className="grid xl:grid-cols-2 gap-9 xl:gap-12 py-10 sm:py-14 xl:py-20 items-center">
        <div className="max-w-xl">
          <p className="flex items-center gap-3 text-cyan-300 font-mono text-xs tracking-widest uppercase">
            <span className="w-8 h-px bg-cyan-400" aria-hidden /> PLC ladder logic analyzer
          </p>
          <h1 className="mt-5 text-[clamp(2.5rem,4.15vw,4.4rem)] font-bold tracking-[-0.05em] leading-[1.06]">
            Find the fault in <span className="text-cyan-300 block">your ladder logic.</span>
          </h1>
          <p className="mt-5 text-slate-300 leading-relaxed max-w-lg">
            Paste rungs or upload a screenshot. Run {RULE_COUNT} checks, trace signals and test changes in the scan simulator.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/analyzer" className="inline-flex items-center gap-2.5 px-4 py-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm">
              <FileCode2 size={17} aria-hidden /> Analyse your own
            </Link>
            <Link to="/analyzer?sample=faulty-demo" className="inline-flex items-center gap-2.5 px-4 py-3 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-100 font-medium text-sm">
              Try the demo <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          <p className="mt-5 flex items-center gap-2 text-slate-400 text-xs"><LockKeyhole size={14} aria-hidden /> Text analysis runs locally in this browser.</p>
        </div>
        <DemoDiagram />
      </section>
      <section className="border-t border-slate-800 pt-8" aria-labelledby="examples">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 id="examples" className="font-semibold tracking-tight text-xl">Example programs</h2>
          <Link to="/analyzer?input=image" className="text-sm text-cyan-300 hover:text-cyan-100 flex items-center gap-2">
            <ImageUp size={16} aria-hidden /> Recognise a screenshot
          </Link>
        </div>
        <div className="mt-4 grid md:grid-cols-3 gap-4">
          {EXAMPLES.map(({ id, icon: Icon, title, text }) => (
            <Link key={id} to={`/analyzer?sample=${id}`} className="group flex flex-col rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/60 p-5">
              <div className="flex items-center justify-between">
                <Icon size={23} className="text-cyan-300" aria-hidden />
                <ArrowUpRight size={17} className="text-slate-400 group-hover:text-cyan-300" aria-hidden />
              </div>
              <h3 className="text-base font-semibold mt-4">{title}</h3>
              <p className="text-slate-400 text-sm mt-1 mb-4 leading-relaxed grow">{text}</p>
              <span className="text-xs font-mono text-slate-400">{getSample(id)?.text.split("\n").filter(line => line.endsWith(";")).length} rungs</span>
            </Link>
          ))}
        </div>
      </section>
      <footer className="my-8 flex flex-wrap justify-between gap-4 text-xs text-slate-400">
        <p className="flex gap-2 max-w-2xl leading-relaxed">
          <ShieldAlert size={17} className="shrink-0 text-amber-300" aria-hidden />
          Advisory use only. Verify any changes with a qualified engineer. Image recognition is experimental and requires a server. Check each recognised rung against the original.
        </p>
        <Link to="/docs" className="inline-flex gap-2 items-center text-slate-300 hover:text-white"><BookOpen size={15} aria-hidden /> Ladder text guide</Link>
      </footer>
    </div>
  );
}
