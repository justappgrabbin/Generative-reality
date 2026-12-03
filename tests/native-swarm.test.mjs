import test from 'node:test';
import assert from 'node:assert/strict';
import {FormLearner,LearnedFormSwarm} from '../src/engine/native/learnedForm.js';
import {rasterizeSurface} from '../src/engine/native/opticalAutomaton.js';

function sample(length,radius){
 const root={id:'r',parent:null,role:'root',dimension:'D3',primitive:'capsule',operation:'smoothUnion',bits:42,offset:[0,0,0],direction:[0,1,0],length,radius};
 return {parts:[root,{...root,id:'child',parent:'r',role:'extension',dimension:'D1',direction:[1,1,0]}]};
}
test('untrained and mismatched examples fail',()=>{
 const l=new FormLearner();assert.throws(()=>l.program());
 assert.throws(()=>l.learn([sample(1,.2),{parts:[]}]));
});
test('rules generalize and recursive growth creates actual pixels',()=>{
 const l=new FormLearner();assert.equal(l.learn([sample(.8,.15),sample(1.2,.25)]),2);
 assert.equal(l.program(.5)[0].length,1);
 const s=new LearnedFormSwarm(l,.5,123);
 assert.equal(s.nodes.length,1);
 for(let i=0;i<200;i++)s.step(.032);
 assert.equal(s.nodes.length,2);
 const mesh=s.frame(24);assert.ok(mesh.triangleCount>0);
 const pixels=rasterizeSurface(mesh,160,120);
 assert.ok(pixels.some((v,i)=>i%4===0&&v!==24));
 l.review(false);assert.throws(()=>l.program());
});
