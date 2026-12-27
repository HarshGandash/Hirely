import { useRef, useState } from 'react';
import { UploadCloud, FileText, X } from 'lucide-react';
export default function UploadBox({ file, setFile }) {
  const inputRef = useRef(null); const [drag,setDrag] = useState(false); const [error,setError] = useState('');
  function accept(f) { setError(''); if (!f) return; if (!f.name.toLowerCase().endsWith('.pdf')) return setError('Please select a PDF file.'); if (f.size>5*1024*1024) return setError('Maximum file size is 5 MB.'); setFile(f); }
  return <div className={`upload-box ${drag?'dragging':''}`} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);accept(e.dataTransfer.files?.[0])}} onClick={()=>!file&&inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={e=>e.key==='Enter'&&!file&&inputRef.current?.click()}>
    <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden onChange={e=>accept(e.target.files?.[0])}/>
    {file ? <div className="file-selected"><div className="file-icon"><FileText/></div><div className="file-meta"><b>{file.name}</b><span>{(file.size/1024).toFixed(0)} KB · PDF document</span></div><button className="icon-button" onClick={e=>{e.stopPropagation();setFile(null)}} aria-label="Remove file"><X size={18}/></button></div> : <><div className="upload-icon"><UploadCloud size={25}/></div><b>Drop your resume here</b><span>or <button className="text-button" onClick={e=>{e.stopPropagation();inputRef.current?.click()}}>browse files</button> from your device</span><small>PDF only · Maximum 5 MB</small></>}
    {error&&<p className="field-error">{error}</p>}
  </div>;
}
