/* The Hebrew listener, run on the phone itself: no sound leaves it.
   Based on ivrit-ai/zipformer2-66m-streaming-he by Yakov Kolani (CC BY 4.0), trained further on Ashkenazic speech.
   In:  {init:{base,files}} once, {start:1}, {audio:Float32Array at 16 kHz} as it arrives, {stop:1}.
   Out: {progress}, {ready}, {text,ms,sec} while listening, {text,final:1} after stop, {error}. */
importScripts('ort/ort.wasm.min.js');
ort.env.wasm.wasmPaths=new URL('ort/',location.href).href;ort.env.wasm.numThreads=1;
const T=141,SHIFT=128,NB=80;let enc,dec,joi,tok,state0;

/* ---------- sound to features, the same way Kaldi does it (25 ms windows every 10 ms, 80 mel bands, edges mirrored) ---------- */
const WIN=new Float64Array(400).map((_,i)=>Math.pow(.5-.5*Math.cos(2*Math.PI*i/399),.85)),mel=f=>1127*Math.log(1+f/700);
const BANK=(()=>{const lo=mel(20),d=(mel(7600)-lo)/(NB+1),b=[];for(let m=0;m<NB;m++){const l=lo+m*d,c=l+d,r=c+d,w=[];for(let k=0;k<256;k++){const x=mel(k*16000/512);if(x>l&&x<r)w.push([k,x<=c?(x-l)/d:(r-x)/d])}b.push(w)}return b})();
const COS=new Float64Array(256),SIN=new Float64Array(256);for(let i=0;i<256;i++){COS[i]=Math.cos(2*Math.PI*i/512);SIN[i]=-Math.sin(2*Math.PI*i/512)}
const REV=new Uint16Array(512);for(let i=0;i<512;i++){let r=0;for(let b=0;b<9;b++)r|=(i>>b&1)<<(8-b);REV[i]=r}
const re=new Float64Array(512),im=new Float64Array(512),fr=new Float64Array(400);
function frame(get){
  let m=0;for(let i=0;i<400;i++)m+=fr[i]=get(i);m/=400;for(let i=0;i<400;i++)fr[i]-=m;
  for(let i=399;i>0;i--)fr[i]-=.97*fr[i-1];fr[0]-=.97*fr[0];
  re.fill(0);im.fill(0);for(let i=0;i<400;i++)re[REV[i]]=fr[i]*WIN[i];
  for(let s=2;s<=512;s*=2){const h=s/2,q=512/s;for(let i=0;i<512;i+=s)for(let k=0;k<h;k++){const c=COS[k*q],d=SIN[k*q],a=i+k,b=a+h,x=re[b]*c-im[b]*d,y=re[b]*d+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}
  const o=new Float32Array(NB);for(let b=0;b<NB;b++){let e=0;for(const[k,w]of BANK[b])e+=w*(re[k]*re[k]+im[k]*im[k]);o[b]=Math.log(Math.max(e,1.1920929e-7))}return o}

/* ---------- loading, kept on the phone after the first time ---------- */
async function load({base,files}){
  const cache=await caches.open('tanya-ear').catch(()=>null),total=files.reduce((s,f)=>s+f.size,0);let got=0;
  const parts={};
  for(const f of files){const key='https://ear.local/'+base+'/'+f.name;let r=cache&&await cache.match(key),buf;
    if(r)buf=new Uint8Array(await r.arrayBuffer());
    else{r=await fetch(f.url);if(!r.ok)throw new Error('download '+r.status);buf=new Uint8Array(f.size);let o=0;const rd=r.body.getReader();
      for(;;){const{done,value}=await rd.read();if(done)break;buf.set(value,o);o+=value.length;postMessage({progress:(got+o)/total})}
      if(o!==f.size)throw new Error('download stopped early');if(cache)await cache.put(key,new Response(buf)).catch(()=>{})}
    got+=f.size;postMessage({progress:got/total});parts[f.name]=buf}
  if(cache)for(const k of await cache.keys())if(!k.url.includes('/'+base+'/'))cache.delete(k); // an older listener
  const names=Object.keys(parts).filter(n=>n.startsWith('encoder')).sort(),e=new Uint8Array(names.reduce((s,n)=>s+parts[n].length,0));let o=0;for(const n of names){e.set(parts[n],o);o+=parts[n].length;delete parts[n]}
  const make=b=>ort.InferenceSession.create(b,{executionProviders:['wasm']});
  enc=await make(e);dec=await make(parts['decoder.onnx']);joi=await make(parts['joiner.onnx']);
  const meta=JSON.parse(new TextDecoder().decode(parts['meta.json']));tok=meta.tokens;
  state0=()=>Object.fromEntries(meta.states.map(s=>{const n=s.shape.reduce((a,b)=>a*b,1);return[s.name,new ort.Tensor(s.type,s.type==='int64'?new BigInt64Array(n):new Float32Array(n),s.shape)]}));
  await run(new Float32Array(T*NB),state0()); // a first pass, so the first words aren't slow
}
async function run(x,st){return enc.run({x:new ort.Tensor('float32',x,[1,T,NB]),...st})}

/* ---------- listening ---------- */
let on=false,buf,len,nf,feats,st,hyp,dout,base0,spent;
async function begin(){buf=new Float32Array(16000*90);len=4800;nf=0;feats=[];base0=0;st=state0();hyp=[0,0];spent=0;dout=await decode();on=true}
async function decode(){return(await dec.run({y:new ort.Tensor('int64',BigInt64Array.from(hyp.slice(-2).map(BigInt)),[1,2])})).decoder_out}
const spell=()=>{ // tokens may be single bytes of a letter
  let s='',b=[];const fl=()=>{if(b.length){s+=new TextDecoder().decode(new Uint8Array(b));b=[]}};
  for(const i of hyp.slice(2)){const t=tok[i],m=/^<0x([0-9A-F]{2})>$/.exec(t);if(m)b.push(parseInt(m[1],16));else{fl();s+=t}}fl();return s.replace(/▁/g,' ').trim()};
function hear(a){if(len+a.length>buf.length)return;buf.set(a,len);len+=a.length;
  const get=s=>i=>{let k=s+i;if(k<0)k=-1-k;return buf[k]};
  while(nf*160-120+400<=len){feats.push(frame(get(nf*160-120)));nf++}}
async function step(){
  while(feats.length-base0>=T){
    const x=new Float32Array(T*NB);for(let i=0;i<T;i++)x.set(feats[base0+i],i*NB);base0+=SHIFT;
    const t=performance.now(),r=await run(x,st);st=Object.fromEntries(Object.keys(st).map(k=>[k,r['new_'+k]]));
    const e=r.encoder_out,[,n,d]=e.dims;
    for(let i=0;i<n;i++){const l=(await joi.run({encoder_out:new ort.Tensor('float32',e.data.slice(i*d,i*d+d),[1,d]),decoder_out:dout})).logit.data;let y=0;for(let k=1;k<l.length;k++)if(l[k]>l[y])y=k;
      if(y!==0&&y!==2){hyp.push(y);dout=await decode()}}
    spent+=performance.now()-t;postMessage({text:spell(),ms:spent,sec:base0/100})}}

let line=Promise.resolve();
onmessage=({data:m})=>{line=line.then(async()=>{
  if(m.init){await load(m.init);postMessage({ready:1})}
  else if(m.start)await begin();
  else if(m.audio&&on){hear(m.audio);await step()}
  else if(m.stop&&on){hear(new Float32Array(26000));await step();on=false;postMessage({text:spell(),final:1,ms:spent,sec:base0/100})}
}).catch(e=>postMessage({error:String(e&&e.message||e)}))};
