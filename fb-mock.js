// In-memory stand-in for firebase-bridge.js, with the same interface. Lets us test the app's Firebase logic offline.
module.exports=`(()=>{
const db={admins:{A1:true}},auth={'admin@x.com':{uid:'A1',pw:'adminpw'}},L=[];let cur=null,cb=null,n=0;
const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v)),keys=p=>p.split('/').filter(Boolean);
const stamp=v=>{if(v&&typeof v==='object'){if(v['.sv']==='timestamp')return Date.now();Object.keys(v).forEach(k=>v[k]=stamp(v[k]))}return v};
const get=p=>keys(p).reduce((o,k)=>o==null?null:o[k],db)??null;
function put(p,v){v=stamp(clone(v));const ks=keys(p);if(!ks.length)return;let o=db;ks.slice(0,-1).forEach(k=>o=(o[k]=o[k]&&typeof o[k]==='object'?o[k]:{}));if(v===null)delete o[ks[ks.length-1]];else o[ks[ks.length-1]]=v}
const fire=()=>L.forEach(l=>l.cb(clone(get(l.p))));
const tick=f=>Promise.resolve().then(f);
window.__db=db;window.__set=(p,v)=>{put(p,v);fire()};
window.DUKA_FB={ready:true,TS:{'.sv':'timestamp'},
 onSession(f){cb=f;setTimeout(()=>f(cur?sess():null),0)},
 async signUp(e,pw,pr){if(auth[e])throw{code:'auth/email-already-in-use'};const uid='U'+(++n);auth[e]={uid,pw};put('users/'+uid,Object.assign({},pr,{t:{'.sv':'timestamp'}}));put('sellers/'+uid,{shop:pr.shop,ph:pr.ph||'',seller:false});cur={uid,email:e};fire();cb&&cb(sess())},
 async login(e,pw){const a=auth[e];if(!a||a.pw!==pw)throw{code:'auth/invalid-credential'};cur={uid:a.uid,email:e};cb&&cb(sess())},
 async logout(){cur=null;cb&&cb(null)},
 watch(p,f){L.push({p,cb:f});setTimeout(()=>f(clone(get(p))),0)},
 async set(p,v){put(p,v);fire()},
 async update(p,o){Object.keys(o).forEach(k=>put((p==='/'?'':p+'/')+k,o[k]));fire()},
 async remove(p){put(p,null);fire()},
 async push(p,v){const id='P'+(++n);put(p+'/'+id,v);fire();return id}};
function sess(){return{uid:cur.uid,email:cur.email,profile:clone(get('users/'+cur.uid)),admin:get('admins/'+cur.uid)===true}}
setTimeout(()=>window.dispatchEvent(new Event('duka-fb')),0);
})();`;
