import { FileText, LayoutDashboard, History, Sparkles } from 'lucide-react';
export default function Sidebar({ page, setPage }) {
  const items = [{id:'analyze',label:'Resume analysis',icon:LayoutDashboard},{id:'history',label:'Analysis history',icon:History}];
  return <aside className="sidebar"><div className="brand"><div className="brand-icon"><FileText size={21}/></div><div><b>ResumeIQ</b><small>CAREER INTELLIGENCE</small></div></div><div className="nav-label">WORKSPACE</div>{items.map(({id,label,icon:Icon})=><button key={id} className={`nav-item ${page===id?'active':''}`} onClick={()=>setPage(id)}><Icon size={18}/>{label}</button>)}<div className="sidebar-bottom"><div className="pro-card"><div className="pro-icon"><Sparkles size={17}/></div><b>Make your next move</b><p>Turn your resume into a stronger career story.</p></div><span className="sidebar-foot">RESUMEIQ · PORTFOLIO EDITION</span></div></aside>;
}
