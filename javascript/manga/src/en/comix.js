const mangayomiSources = [{ id: 5738565392, name: "Comix", lang: "en", baseUrl: "https://comix.to", apiUrl: "https://comix.to/api/v1/", iconUrl: "https://comix.to/images/icon_512x512.png", typeSource: "single", itemType: 0, version: "0.2.0", pkgPath: "manga/src/en/comix.js" }];

const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
const b64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function b64bytes(s) { const out=[]; let n=0,bits=0; for(const c of s.replace(/-/g,"+").replace(/_/g,"/").replace(/=+$/, "")){const v=b64.indexOf(c);if(v<0)continue;n=(n<<6)|v;bits+=6;if(bits>=8){bits-=8;out.push((n>>bits)&255)}}return out; }
function b64url(bytes) { let out=""; for(let i=0;i<bytes.length;i+=3){const a=bytes[i],b=bytes[i+1],c=bytes[i+2];out+=b64[a>>2]+b64[((a&3)<<4)|(b===undefined?0:b>>4)];if(b!==undefined)out+=b64[((b&15)<<2)|(c===undefined?0:c>>6)];if(c!==undefined)out+=b64[c&63]}return out.replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_"); }
function utf8(s) { const encoded=unescape(encodeURIComponent(s));return Array.from(encoded,c=>c.charCodeAt(0)); }
function sha(iv, input) {
  const bytes = Array.isArray(input)?input.slice():utf8(input), len = bytes.length, blocks = Math.floor((len + 8) / 64) + 1;
  bytes.push(128); while (bytes.length < blocks * 64) bytes.push(0);
  const bits = (len + 64) * 8; for (let i=0;i<8;i++) bytes[bytes.length-1-i] = Math.floor(bits / 2**(8*i)) & 255;
  const h = iv.slice(), w = new Int32Array(64), rr=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let off=0;off<bytes.length;off+=64){
    for(let i=0;i<16;i++) w[i]=(bytes[off+4*i]<<24)|(bytes[off+4*i+1]<<16)|(bytes[off+4*i+2]<<8)|bytes[off+4*i+3];
    for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2],s0=rr(a,7)^rr(a,18)^(a>>>3),s1=rr(b,17)^rr(b,19)^(b>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)|0;}
    let [a,b,c,d,e,f,g,z]=h;
    for(let i=0;i<64;i++){const s1=rr(e,6)^rr(e,11)^rr(e,25),t1=(z+s1+((e&f)^(~e&g))+K[i]+w[i])|0,s0=rr(a,2)^rr(a,13)^rr(a,22),t2=(s0+((a&b)^(a&c)^(b&c)))|0;z=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;}
    [a,b,c,d,e,f,g,z].forEach((v,i)=>h[i]=(h[i]+v)|0);
  }
  return h.flatMap(x=>[(x>>>24)&255,(x>>>16)&255,(x>>>8)&255,x&255]);
}

class DefaultExtension extends MProvider {
  constructor(){ super(); this.client=new Client(); this.key=null; }
  get api(){ return (this.source.baseUrl||"https://comix.to")+"/api/v1"; }
  async text(url,headers={}){ return (await this.client.get(url,headers)).body; }
  async loadKey(){
    if(this.key) return this.key;
    const base=this.source.baseUrl||"https://comix.to", home=await this.text(base);
    const main=home.match(/<script[^>]+src=["']([^"']*\/dist\/main-[^"']+)["']/i)?.[1];
    if(!main) throw Error("Unable to locate Comix API key script");
    const mainUrl=this.resolve(main,base), js=await this.text(mainUrl), ap=js.match(/\.\/(apicore-[\w-]+\.js)/)?.[1];
    if(!ap) throw Error("Unable to locate Comix API key module");
    let src=await this.text(this.resolve(ap,mainUrl));
    src=src.replace(/import\{n as ([\w$]+),r as ([\w$]+),t as ([\w$]+)\}from"[^"]*";?/g,"const $1=globalThis.__n,$2=globalThis.__r,$3=globalThis.__t;").replace(/export\{[^}]*\};?/g,"");
    globalThis.__t=(fn)=>{let m;return()=>m||(fn((m={exports:{}}).exports,m),fn=null,m.exports)};
    globalThis.__n=(a,b)=>{const c={};for(const d in a)Object.defineProperty(c,d,{get:a[d],enumerable:true});return b?c:Object.defineProperty(c,Symbol.toStringTag,{value:"Module"}),c};
    globalThis.__r=(a,b,c)=>{c=a!=null?Object.create(Object.getPrototypeOf(a)):{};Object.defineProperty(c,"default",{value:a,enumerable:true});if(b&&typeof b==="object")for(const k of Object.getOwnPropertyNames(b))if(!Object.hasOwn(c,k)&&k!=="default")Object.defineProperty(c,k,{get:()=>b[k],enumerable:true});return c};
    try{(0,eval)(src)}catch(_){}
    let found;
    for(const n of Object.getOwnPropertyNames(globalThis)){try{const o=globalThis[n];if(o&&typeof o==="object"&&typeof o.kid==="string"&&typeof o.material==="function"){const m=Array.from(o.material(),v=>v&255);if(m.length===1088){found={id:o.kid,inner:[],outer:[],mask:m.slice(64)};for(let i=0;i<8;i++){found.inner.push((m.slice(i*4,i*4+4).reduce((a,v)=>(a<<8)|v,0))|0);found.outer.push((m.slice(32+i*4,36+i*4).reduce((a,v)=>(a<<8)|v,0))|0)}break}}}catch(_){}}
    if(!found) throw Error("Unable to read Comix API key");
    this.key=found; return found;
  }
  resolve(path,base){if(/^https?:\/\//i.test(path))return path;return (base.match(/^https?:\/\/[^/]+/i)||[base])[0]+(path.startsWith("/")?path:"/"+path)}
  canonical(url){
    const part=url.replace(/^https?:\/\/[^/]+/i,""),[rawPath,query=""]=part.split("?"),path=rawPath.replace(/^\/api\/v1/,"");
    const pairs=query?query.split("&").map(x=>x.split("=").map(decodeURIComponent)):[];
    const entries=pairs.filter(([k])=>k!=="_").map(([k,v],i)=>{const base=k.split("[")[0], arr=k.endsWith("[]"), index=arr?pairs.slice(0,i).filter(x=>x[0]===k).length:0;return {base,nested:arr?"":k.slice(base.length),index,text:arr?`${base}[${index}]=${v}`:`${k}=${v}`}}).sort((a,b)=>a.base.localeCompare(b.base)||a.nested.localeCompare(b.nested)||a.index-b.index);
    return path+(entries.length?"?"+entries.map(x=>x.text).join("&"):"");
  }
  async apiGet(url,from="/browse",retried=false){
    const k=await this.loadKey(), digest=sha(k.outer,sha(k.inner,this.canonical(url))), sig=k.id+"."+b64url(digest.slice(0,12));
    const signed=url+(url.includes("?")?"&":"?")+"_="+encodeURIComponent(sig);
    const res=await this.client.get(signed,{Accept:"application/json","X-Requested-With":"XMLHttpRequest","X-Rt":"0",Referer:(this.source.baseUrl||"https://comix.to")+from});
    let body=res.body;
    try{const refusal=JSON.parse(body);if(refusal.error==="captcha_required")throw Error("Open Comix in the app web view to pass its site check");if(refusal.code?.content==="key_retired"||refusal.code?.content==="invalid_token"){this.key=null;if(!retried)return this.apiGet(url,from,true);throw Error("Comix API key expired; retry the request")}}catch(e){if(String(e).includes("site check")||String(e).includes("key expired"))throw e}
    const enc=res.headers&&(res.headers["x-enc"]||res.headers["X-Enc"]);
    if(enc==="2") { const data=b64bytes(JSON.parse(body).e), start=((data[0]&255)<<8)|(data[1]&255), mask=k.mask, plain=data.slice(2).map((v,i)=>String.fromCharCode(v^mask[(start+i)%1024])).join("");body=decodeURIComponent(escape(plain)); }
    return JSON.parse(body);
  }
  url(path,params={}){const q=[];for(const [k,v] of Object.entries(params))for(const x of Array.isArray(v)?v:[v])if(x!==""&&x!=null)q.push(encodeURIComponent(k)+"="+encodeURIComponent(x));return this.api+"/"+path+(q.length?"?"+q.join("&"):"")}
  manga(x){return {name:x.title,imageUrl:x.poster?.large||x.poster?.medium,link:x.url||`/title/${x.id}`}}
  async list(url,from){const r=(await this.apiGet(url,from)).result;return {list:r.items.map(x=>this.manga(x)),hasNextPage:r.meta.page<r.meta.lastPage}}
  async getPopular(page){return this.list(this.url("manga",{"order[score]":"desc","content_rating[]":["safe","suggestive"],page,limit:28}),"/browse")}
  async getLatestUpdates(page){return this.list(this.url("manga",{"order[chapter_updated_at]":"desc","content_rating[]":["safe","suggestive"],page,limit:28}),"/browse")}
  async search(query,page,filters){const p={page,limit:28};for(const f of filters||[]){if(f.name==="Sort"){const v=f.values[f.state];if(v)p[`order[${v.value}]`]=v.order||"desc"}else if(f.type_name==="GroupFilter"){const key={Type:"types[]",Status:"statuses[]"}[f.name];if(key)for(const x of f.state)if(x.state)p[key]=p[key]||[],p[key].push(x.value)}else if(f.name==="Genres"){for(const x of f.state){const key=x.state===1?"genres_in[]":x.state===2?"genres_ex[]":null;if(key)p[key]=p[key]||[],p[key].push(x.value)}}else if((f.name==="Min Chapters"||f.name==="Minimum Chapter Length")&&f.state)p.min_chap=f.state;else if(f.name==="From"&&f.values[f.state]?.value)p.year_from=f.values[f.state].value;else if(f.name==="To"&&f.values[f.state]?.value)p.year_to=f.values[f.state].value;else if(f.name==="Content rating"){const ratings=["safe","suggestive","erotica","pornographic"];const upto=ratings.indexOf(f.values[f.state]?.value);p["content_rating[]"]=upto<0?ratings:ratings.slice(0,upto+1)}}if(query?.trim())p.keyword=query.trim();else if(!Object.keys(p).some(k=>k.startsWith("order[")))p["order[score]"]="desc";return this.list(this.url("manga",p),"/browse")}
  status(s){return ({releasing:0,finished:1,on_hiatus:2,discontinued:3})[s]??5}
  relativeDate(value){const m=(value||"").trim().toLowerCase().replace(/ ago$/,"").match(/^(\d+)\s*(s|sec|secs|m|min|mins|h|hr|hrs|d|day|days|w|week|weeks|mo|mos|month|months|y|yr|yrs|year|years)$/);if(!m)return "0";const unit=m[2],factor=({s:1,sec:1,secs:1,m:60,min:60,mins:60,h:3600,hr:3600,hrs:3600,d:86400,day:86400,days:86400,w:604800,week:604800,weeks:604800,mo:2592000,mos:2592000,month:2592000,months:2592000,y:31536000,yr:31536000,yrs:31536000,year:31536000,years:31536000})[unit];return String(Date.now()-Number(m[1])*factor*1000)}
  async getDetail(url){const id=url.replace(/^.*\//,"").split("-")[0], d=(await this.apiGet(this.url("manga/"+id),"/title/"+id)).result;let chapters=[],page=1,last=1;do{const x=(await this.apiGet(this.url(`manga/${id}/chapters`,{"order[number]":"desc",limit:100,page,v:0,w:0}),`/title/${id}`)).result;last=x.meta?.lastPage||1;chapters.push(...x.items);page++}while(page<=last);const chosen=new Map();for(const c of chapters){const p=chosen.get(c.number),official=c.isOfficial===true||c.group?.id===10702,old=p&&(p.isOfficial===true||p.group?.id===10702);if(!p||official&&!old||official===old&&(c.votes>p.votes||c.votes===p.votes&&c.id>p.id))chosen.set(c.number,c)}
    const ch=Array.from(chosen.values()).map(c=>({name:`${c.volume>0?`Vol. ${c.volume} `:""}Chapter ${String(c.number).replace(/\.0$/,"")}${c.name?": "+c.name:""}`,url:c.url||`chapters/${c.id}`,dateUpload:this.relativeDate(c.createdAtFormatted),scanlator:c.group?.name||c.creator?.name||(c.isOfficial?"Official":"Unknown")}));
    const terms=a=>(a||[]).map(x=>x.title), types={manhwa:"Manhwa",manhua:"Manhua",manga:"Manga"},base=this.source.baseUrl||"https://comix.to",image=d.poster?.large||d.poster?.medium;return {name:d.title,description:[d.rated_avg?`Rating: ${d.rated_avg}`:"",d.synopsis||""].filter(Boolean).join("\n\n"),imageUrl:image?this.resolve(image,base):null,author:terms(d.authors||d.author).join(", "),artist:terms(d.artists||d.artist).join(", "),genre:[types[d.type]||"Other",...terms(d.formats),...terms(d.genres||d.genre),...terms(d.demographics||d.demographic),...terms(d.tags||d.theme)].filter(Boolean),status:this.status(d.status),chapters:ch}}
  async getPageList(url){const id=url.split("/").pop().split("-")[0],r=(await this.apiGet(this.url(`chapters/${id}`,{v:0,w:0}),url)).result,pages=r.pages?.items||r.images||[];if(!pages.length)throw Error("No pages found");return pages.map(x=>({url:x.url,headers:{Referer:(this.source.baseUrl||"https://comix.to")+"/"}}))}
  getFilterList(){const years=[];for(let y=new Date().getFullYear()+1;y>=1928;y--)years.push({type_name:"SelectOption",name:String(y),value:String(y)});return [{type_name:"SelectFilter",name:"Sort",state:0,values:[["Score","score"],["Latest Updated","chapter_updated_at"],["Newest","created_at"],["Rating","rated_avg"],["Title","title"]].map(([name,value])=>({type_name:"SelectOption",name,value}))},{type_name:"GroupFilter",name:"Status",state:["Releasing","Finished","On Hiatus","Discontinued"].map((name,i)=>({type_name:"CheckBox",name,value:["releasing","finished","on_hiatus","discontinued"][i]}))},{type_name:"GroupFilter",name:"Type",state:["manga","manhwa","manhua","other"].map(value=>({type_name:"CheckBox",name:value,value}))},{type_name:"GroupFilter",name:"Genres",state:["Action:6","Adult:87264","Adventure:7","Comedy:9","Drama:11","Ecchi:87265","Fantasy:12","Hentai:87266","Romance:23","Smut:87268"].map(s=>({type_name:"TriState",name:s.split(":")[0],value:s.split(":")[1]}))},{type_name:"TextFilter",name:"Min Chapters",state:""},{type_name:"SelectFilter",name:"Year From",state:years.length,values:[...years,{type_name:"SelectOption",name:"Any",value:""}]},{type_name:"SelectFilter",name:"Year To",state:0,values:[{type_name:"SelectOption",name:"Any",value:""},...years]}]}
}
