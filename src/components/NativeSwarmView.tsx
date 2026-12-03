import React,{useEffect,useRef,useState} from 'react';
import { FormLearner, LearnedFormSwarm } from '../engine/native/learnedForm.js';
import { rasterizeSurface } from '../engine/native/opticalAutomaton.js';

export default function NativeSwarmView({onBack}:{onBack:()=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const learner=useRef<any>(null);
  const swarm=useRef<any>(null);
  const angle=useRef(.55);
  const drag=useRef<number|null>(null);
  const [mix,setMix]=useState(.5);
  const [playing,setPlaying]=useState(false);
  const [message,setMessage]=useState('Import two aligned structural examples to begin. No preloaded character.');
  const [stats,setStats]=useState({parts:0,triangles:0,feedback:0,tick:0});
  const [trained,setTrained]=useState(false);
  const [resolution,setResolution]=useState(24);
  const [revision,setRevision]=useState(0);
  async function load(file:File) {
    try {
      if(file.size>512000)throw new Error('Reference JSON exceeds 512 KB');
      const samples=JSON.parse(await file.text());
      const l=new FormLearner();const count=l.learn(samples);
      const s=new LearnedFormSwarm(l,mix);
      learner.current=l;swarm.current=s;
      setTrained(true);setPlaying(true);setRevision(r=>r+1);
      setMessage(count+' tentative local rules acquired. Inspect the generated form, then accept or reject.');
    } catch(e){setMessage(String(e));}
  }
  function rebuild() {
    if(!learner.current)return;
    try{swarm.current=new LearnedFormSwarm(learner.current,mix);setPlaying(true);setRevision(r=>r+1);setMessage('Reconstructed from learned rules, not a saved mesh.');}
    catch(e){setMessage(String(e));}
  }
  function review(ok:boolean){
    learner.current?.review(ok);
    if(!ok){swarm.current=null;setTrained(false);setPlaying(false);setStats({parts:0,triangles:0,feedback:0,tick:0});setRevision(r=>r+1);}
    setMessage(ok?'Owner confirmed the current grammar.':'Rejected grammar retracted; import corrected examples.');
  }
  useEffect(()=>{
    let raf=0,last=0;
    const frame=(now:number)=>{
      try {
        const cv=canvas.current,ctx=cv?.getContext('2d'),s=swarm.current;
        if(cv&&ctx&&now-last>=125){
          last=now;
          if(s){
            if(playing)for(let i=0;i<3;i++)s.step(.032);
            const mesh=s.frame(resolution);
            const pixels=rasterizeSurface(mesh,cv.width,cv.height,angle.current);
            const image=ctx.createImageData(cv.width,cv.height);image.data.set(pixels);ctx.putImageData(image,0,0);
            setStats({parts:s.nodes.length,triangles:mesh.triangleCount,feedback:s.metrics.phenotypeFeedbackEvents,tick:s.tick});
          }else{ctx.fillStyle='#18141e';ctx.fillRect(0,0,cv.width,cv.height);}
        }
        raf=requestAnimationFrame(frame);
      }catch(e){setPlaying(false);setMessage('Native runtime stopped: '+String(e));}
    };
    raf=requestAnimationFrame(frame);return()=>cancelAnimationFrame(raf);
  },[playing,resolution,revision]);
  return <main className="min-h-[100dvh] bg-[#18141e] text-[#eee3f1] p-4 overflow-auto">
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex justify-between items-center gap-3"><h1 className="text-xl font-semibold">Native swarm form studio</h1><button className="px-3 py-2 rounded bg-[#453052]" onClick={onBack}>Return to Commons</button></div>
      <p className="text-sm">Experimental native form pathway. The swarm grows a continuous surface; its CPU optical automaton produces the screen pixels.</p>
      <canvas ref={canvas} width={320} height={240} className="w-full max-h-[52vh] object-contain rounded bg-[#18141e] touch-none"
        onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{if(drag.current!==null){angle.current+=(e.clientX-drag.current)*.012;drag.current=e.clientX;}}}
        onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}/>
      <p className="text-sm tabular-nums">{stats.parts} units · {stats.triangles} triangles · {stats.feedback} strain feedback events · tick {stats.tick}</p>
      <div className="flex flex-wrap gap-2 items-center">
        <label className="px-3 py-2 rounded bg-[#453052] cursor-pointer">Import reference JSON<input type="file" accept=".json,application/json" className="sr-only" onChange={e=>{const f=e.target.files?.[0];if(f)void load(f);e.target.value='';}}/></label>
        <button disabled={!trained} className="px-3 py-2 rounded bg-[#453052] disabled:opacity-40" onClick={()=>setPlaying(p=>!p)}>{playing?'Pause':'Grow'}</button>
        <button disabled={!trained} className="px-3 py-2 rounded bg-[#453052] disabled:opacity-40" onClick={rebuild}>Reconstruct</button>
        <button disabled={!trained} className="px-3 py-2 rounded bg-[#28584e] disabled:opacity-40" onClick={()=>review(true)}>Accept grammar</button>
        <button disabled={!trained} className="px-3 py-2 rounded bg-[#69394e] disabled:opacity-40" onClick={()=>review(false)}>Reject grammar</button>
      </div>
      <label className="block text-sm">Learned parameter variation: {Math.round(mix*100)}%<input className="block w-full" type="range" min="0" max="1" step=".05" value={mix} onChange={e=>setMix(Number(e.target.value))}/></label>
      <label className="block text-sm">Surface resolution <select className="bg-[#392b43] rounded p-1" value={resolution} onChange={e=>setResolution(Number(e.target.value))}><option value={16}>16</option><option value={24}>24</option><option value={32}>32</option><option value={40}>40</option></select></label>
      <p role="status" className="text-sm">{message}</p>
      <details className="text-sm"><summary>Reference input specification</summary><p>Import a JSON array with exactly two objects, each containing a parts array. Use matching part IDs and topology. Each part has id, parent (null for root), role, dimension (D1–D4), primitive (capsule, ellipsoid, cylinder, torus, box), operation (smoothUnion or smoothSubtract), bits (0–63), offset and direction (three numbers each), length, radius, optional jointAmp. No images or arbitrary anatomy inference in this version.</p></details>
    </div>
  </main>;
}
