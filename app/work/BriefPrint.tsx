import { signaturePath } from "../components/signaturePath";
import s from "./BriefPrint.module.css";

// The reverse of the last projection is the sheet on the brief.
export function BriefPrint({ dock = false }: { dock?: boolean }) {
  return <span className={s.paper} aria-hidden="true">
    <svg className={s.signature} viewBox="0 0 180 96" aria-hidden="true">
      <path d={signaturePath} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    <i className={s.mark} data-relay-brief={dock || undefined}/>
  </span>;
}

export function BriefDock() {
  return <div className={s.dock} data-print-dock aria-hidden="true"><BriefPrint dock /></div>;
}

export function FoldingPrint() {
  return <div className={s.flight} data-print-plane aria-hidden="true">
    <div className={s.turn}>
      <div className={s.front}><img src="/studio-media/pleat-poster.webp" width="960" height="540" alt="" /></div>
      <div className={s.back}><BriefPrint /></div>
    </div>
    <i className={s.release} data-relay-release/>
  </div>;
}
