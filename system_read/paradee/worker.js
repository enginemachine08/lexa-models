{const w=console.warn;console.warn=(...a)=>{if(String(a[0]).includes('Unknown model class'))return;w.apply(console,a)}}
let KokoroTTS,toMisaki,AutoModel,Tensor,ph=null,model=null,vocab=null,busy=false;const Q=[];
const B=new URL('../',self.location.href).href;

async function boot(){
 ({KokoroTTS}=await import(B+'kokoro/kokoro.web.js'));
 ({toMisaki}=await import('./misaki.js'));
 let env;({AutoModel,Tensor,env}=await import(B+'transformers.js/transformers.min.js'));
 env.allowRemoteModels=false;env.allowLocalModels=true;
 env.localModelPath=B+'models/';
 env.backends.onnx.wasm.wasmPaths=B+'transformers.js/';
 env.backends.onnx.wasm.numThreads=1;
 ph=new KokoroTTS(null,null);
 ph.tokenizer=ps=>({input_ids:ps});
 ph.generate_from_ids=async ps=>ps;
 const r=await fetch(B+'models/local/paradee/config.json');
 if(!r.ok)throw Error('config.json not found at models/local/paradee/');
 vocab=(await r.json()).vocab;
 model=await AutoModel.from_pretrained('local/paradee',{dtype:'fp32',device:'wasm'});
}
const toIds=ps=>{const a=[0];for(const c of ps){const v=vocab[c];if(v!==undefined)a.push(v)}
 if(a.length>511)a.length=511;a.push(0);return a};
async function synth(text,slow){
 const ps=toMisaki(await ph.generate(text,{voice:'af_heart'}));
 const ids=toIds(ps);
 const out=await model({
  input_ids:new Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),
  speed:new Tensor('float32',new Float32Array([slow?.7:1]),[1])});
 const w=out.waveform||Object.values(out)[0];
 return new Float32Array(w.data)}

function next(){const k=Q.findIndex(d=>!d.pre);return Q.splice(k>=0?k:0,1)[0]}
async function handle(d){
 try{
  if(d.type==='load'){await boot();await synth('Hello.',false);self.postMessage({id:d.id,type:'ready'})}
  else if(d.type==='say'){
   const t0=Date.now();const a=await synth(d.text,d.slow);
   self.postMessage({id:d.id,type:'audio',audio:a,sr:24000,ms:Date.now()-t0},[a.buffer]);
  }
 }catch(err){self.postMessage({id:d.id,type:'error',msg:String(err&&err.stack||err&&err.message||err)})}}
async function pump(){if(busy)return;busy=true;while(Q.length)await handle(next());busy=false}
self.onmessage=e=>{const d=e.data;
 if(d.type==='bump'){const x=Q.find(y=>y.id===d.target);if(x)x.pre=false;return}
 if(d.type==='prune'){const keep=new Set(d.keep);for(let k=Q.length-1;k>=0;k--){const x=Q[k];if(x.pre&&!keep.has(x.id)){Q.splice(k,1);self.postMessage({id:x.id,type:'skip'})}}return}
 Q.push(d);pump()};