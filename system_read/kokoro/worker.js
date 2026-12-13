import {KokoroTTS} from './kokoro.web.js';
let tts=null,busy=false;const Q=[];
function next(){const k=Q.findIndex(d=>!d.pre);return Q.splice(k>=0?k:0,1)[0]}
async function handle(d){
 try{
  if(d.type==='load'){
   tts=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});
   await tts.generate('Hello.',{voice:'af_heart'});
   self.postMessage({id:d.id,type:'ready'});
  }else if(d.type==='say'){
   const t0=Date.now();
   const out=await tts.generate(d.text,{voice:'af_heart',speed:d.slow?.7:1});
   const a=out.audio;
   self.postMessage({id:d.id,type:'audio',audio:a,sr:out.sampling_rate,ms:Date.now()-t0},[a.buffer]);
  }
 }catch(err){self.postMessage({id:d.id,type:'error',msg:String(err&&err.message||err)})}}
async function pump(){if(busy)return;busy=true;while(Q.length)await handle(next());busy=false}
self.onmessage=e=>{const d=e.data;
 if(d.type==='bump'){const x=Q.find(y=>y.id===d.target);if(x)x.pre=false;return}
 if(d.type==='prune'){const keep=new Set(d.keep);for(let k=Q.length-1;k>=0;k--){const x=Q[k];if(x.pre&&!keep.has(x.id)){Q.splice(k,1);self.postMessage({id:x.id,type:'skip'})}}return}
 Q.push(d);pump()};