import { MorphogenesisEngine } from './donor/morphogenesis.js';
import { AutoLingLearner, DiseminerMemory } from './donor/kleinPrimitives.js';
import { createCanonicalAddress, evaluateKleinTool } from './donor/ontologyAddress.js';
import { getHexagramByBits } from './donor/iching.js';
import { extractSDFSurface } from './donor/sdfMesher.js';

const ID = /^[a-zA-Z0-9_-]{1,48}$/;
const shapes = ['capsule','ellipsoid','cylinder','torus','box'];
const ops = ['smoothUnion','smoothSubtract'];
const dims = ['D1','D2','D3','D4'];
const clamp = (x,a,b) => Math.max(a, Math.min(b,x));
function check(condition,message) { if(!condition) throw new Error(message); }
function scalar(x,lo,hi,label) {
  check(typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi, 'Invalid '+label);
  return x;
}
function vector(x,lo,hi,label) {
  check(Array.isArray(x) && x.length===3, 'Expected three values for '+label);
  return x.map(v=>scalar(v,lo,hi,label));
}
function tokens(p) {
  return [p.parent??'ROOT',p.role,p.dimension,p.primitive,p.operation,p.bits,...p.offset,...p.direction,p.length,p.radius,p.jointAmp].map(String);
}
function normalize(sample) {
  check(Array.isArray(sample?.parts) && sample.parts.length>0 && sample.parts.length<=32, 'Reference must contain 1–32 parts');
  const byId=new Map();
  for(const raw of sample.parts) {
    check(raw && typeof raw.id==='string' && ID.test(raw.id) && raw.id!=='ROOT' && !byId.has(raw.id), 'Invalid or duplicate part id');
    check(typeof raw.role==='string' && ID.test(raw.role), 'Invalid role');
    check(raw.parent===null || (typeof raw.parent==='string' && ID.test(raw.parent)), 'Invalid parent');
    check(dims.includes(raw.dimension), 'Use D1–D4; Space emerges');
    check(shapes.includes(raw.primitive) && ops.includes(raw.operation), 'Unknown geometric operation');
    const bits=scalar(raw.bits,0,63,'bits'); check(Number.isInteger(bits),'Bits must be integer');
    const direction=vector(raw.direction,-1,1,'direction');
    check(Math.hypot(...direction)>1e-5,'Zero direction');
    byId.set(raw.id,{id:raw.id,parent:raw.parent,role:raw.role,dimension:raw.dimension,primitive:raw.primitive,operation:raw.operation,bits,
      offset:vector(raw.offset,-4,4,'offset'),direction,length:scalar(raw.length,.04,4,'length'),radius:scalar(raw.radius,.03,2,'radius'),jointAmp:scalar(raw.jointAmp??.08,0,.6,'jointAmp')});
  }
  const roots=[...byId.values()].filter(p=>p.parent===null);
  check(roots.length===1 && roots[0].operation==='smoothUnion','One additive root is required');
  const sorted=[], seen=new Set();
  function visit(p,depth) {
    check(depth<=8 && !seen.has(p.id),'Invalid reference hierarchy');
    seen.add(p.id); sorted.push({...p,depth});
    for(const child of byId.values()) if(child.parent===p.id) visit(child,depth+1);
  }
  visit(roots[0],0);
  check(seen.size===byId.size,'Unreachable parent or cycle');
  return sorted;
}

/** Induce a composable, local rule per observed parent-child relation.
 * No built-in object/anatomy templates. V1 intentionally handles aligned,
 * structured examples only; image-to-structure induction is not implemented.
 */
export class FormLearner {
  constructor() { this.autoling=new AutoLingLearner(); this.diseminer=new DiseminerMemory(); this.rules=[]; }
  learn(samples) {
    check(Array.isArray(samples) && samples.length===2,'Provide exactly two aligned reference samples');
    const [a,b]=samples.map(normalize);
    const bm=new Map(b.map(p=>[p.id,p]));
    check(a.length===b.length,'References must share a part vocabulary');
    const next=new AutoLingLearner(), memory=new DiseminerMemory();
    const rules=a.map(p=>{
      const q=bm.get(p.id); check(q,'Missing corresponding part '+p.id);
      const ta=tokens(p),tb=tokens(q);
      check(ta.slice(0,5).every((x,i)=>x===tb[i]),'Structural mismatch at '+p.id);
      const learned=next.induceRuleFromExamples(p.id,ta,tb);
      check(learned.ok,'AUTOLING could not induce '+p.id);
      memory.ingest(ta.slice(0,5).join(' '),{part:p.id});
      memory.ingest(tb.slice(0,5).join(' '),{part:p.id});
      return {id:p.id,parent:p.parent,depth:p.depth,rule:learned.rule,a:ta,b:tb};
    });
    this.autoling=next; this.diseminer=memory; this.rules=rules;
    return rules.length;
  }
  program(mix=.5) {
    check(this.rules.length>0,'Train using reference data first');
    mix=scalar(mix,0,1,'mix');
    return this.rules.map(r=>{
      // Execute the learned pattern directly, not a stored mesh or a copied whole example.
      const t=r.rule.pattern.map((v,i)=>{
        if(!v.startsWith('$')) return v;
        if(i===5) return mix<.5?r.a[i]:r.b[i];
        return String(Number(r.a[i])*(1-mix)+Number(r.b[i])*mix);
      });
      const d=t.slice(9,12).map(Number);
      if(Math.hypot(...d)<1e-5) d.splice(0,3,...r.a.slice(9,12).map(Number));
      return {id:r.id,parent:r.parent,depth:r.depth,role:t[1],dimension:t[2],primitive:t[3],operation:t[4],bits:Number(t[5]),offset:t.slice(6,9).map(Number),direction:d,length:Number(t[12]),radius:Number(t[13]),jointAmp:Number(t[14])};
    });
  }
  review(accepted) {
    for(const r of this.rules) this.autoling.applyInformantFeedback(r.rule.id,accepted?'YES':'NO','owner visual review');
    if(!accepted) this.rules=[];
  }
}

/** One organism, with locally executed genotype rules and continuously evolving
 * phenotype. Retains donor activation, strain feedback, bonds, colors and memory.
 */
export class LearnedFormSwarm extends MorphogenesisEngine {
  constructor(learner,mix=.5,seed=42064) {
    super({seed});
    this.programRules=learner.program(mix);
    // The donor constructor starts a demonstration target; discard that seed and
    // all of its state before creating the actual learned organism.
    this.nodes=[]; this.nodeMap.clear(); this.bonds=[]; this.nextNodeSeq=1;
    this.ledger.entries && (this.ledger.entries.length=0);
    this.memory.clearLiveCausalLog();
    this.partNodes=new Map(); this.nodeParts=new Map();
    this.childrenByPart=new Map();
    for(const p of this.programRules) {
      if(!this.childrenByPart.has(p.parent)) this.childrenByPart.set(p.parent,[]);
      this.childrenByPart.get(p.parent).push(p);
    }
    this.spawnLearned(this.childrenByPart.get(null)[0],null);
    this.selectedNodeId=this.nodes[0].id;
    this.updateKinematicsAndField();
  }
  spawnLearned(p,parent) {
    const h=getHexagramByBits(p.bits);
    const index=this.programRules.indexOf(p);
    const addr=createCanonicalAddress({dimension:p.dimension,gate:h.number,arc:index});
    const n=this.spawnNode({parentId:parent?.id??null,dimensionId:p.dimension,bits:p.bits,canonicalAddress:addr,depth:p.depth,branchSlot:index,role:p.role,localOffset:p.offset,localDir:p.direction,length:p.length,radius:p.radius,sdfPrimitive:p.primitive,csgOp:p.operation,jointAmp:p.jointAmp,cause:'learned-local-rule'});
    // At maturity the initial learned dimensions correspond to the reference
    // parameters; later genotype mutations may alter them.
    n.phenotype.baseLength=p.length/Math.max(.001,n.genotype.traits.elongationFactor);
    n.phenotype.baseRadius=p.radius/Math.max(.001,n.genotype.traits.basalFactor);
    this.partNodes.set(p.id,n); this.nodeParts.set(n.id,p.id);
    return n;
  }
  executeGenotypeRules(node) {
    if(!this.childrenByPart || node.damaged || !node.alive || node.phenotype.growthProgress<.72) return false;
    const key=this.nodeParts.get(node.id);
    const neighbors=[node.parentId,...node.childIds].map(id=>this.nodeMap.get(id)).filter(Boolean);
    node.genotype.kleinState=evaluateKleinTool(node.genotype.bits,node.canonicalAddress.base-1,neighbors.length?neighbors.map(n=>({bits:n.genotype.bits,dimIndex:n.canonicalAddress.base-1,dir:n.phenotype.worldDir})): [{bits:node.genotype.bits,dimIndex:node.canonicalAddress.base-1,dir:node.phenotype.worldDir}]);
    const next=(this.childrenByPart.get(key)||[]).find(p=>!this.partNodes.has(p.id));
    if(!next) return false;
    this.spawnLearned(next,node); return true;
  }
  frame(resolution=24) { return extractSDFSurface(this.nodes,{resolution:clamp(Math.round(resolution),16,40)}); }
}
