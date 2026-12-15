// Local-mode end-to-end test (Firebase blocked). Usage: ADMIN_EMAIL=.. ADMIN_PASSWORD=.. node tests/smoke.js
const {chromium}=require('playwright'),path=require('path'),serve=require('./serve');
const EM=process.env.ADMIN_EMAIL,PW=process.env.ADMIN_PASSWORD;
(async()=>{const srv=await serve(path.resolve(__dirname,'../www')),FILE=srv.url;const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:430,height:900}})).newPage();p.setDefaultTimeout(4000);
const errs=[];let ok=0;p.on('pageerror',e=>errs.push('PAGEERR '+e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' | ')));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_|Failed to load/.test(m.text()))errs.push('CONSOLE '+m.text())});
await p.route('**/firebase-bridge.js',r=>r.fulfill({body:'',contentType:'text/javascript'}));await p.goto(FILE);await p.waitForTimeout(500);
const S=async(n,f)=>{try{await f();ok++}catch(e){errs.push('STEP '+n+': '+e.message.split('\n')[0])}};
const on=async id=>{if(!await p.locator(id+'.on').count())throw new Error(id+' not shown')};
const must=(c,m)=>{if(!c)throw new Error(m)};
const png=async(w,draw)=>Buffer.from(await p.evaluate(([w,d])=>{const c=document.createElement('canvas');c.width=c.height=w;const x=c.getContext('2d');new Function('x','w',d)(x,w);return c.toDataURL('image/png').split(',')[1]},[w,draw]),'base64');
// ---- basics
await S('default currency is UGX',async()=>must(/USh/.test(await p.locator('.hs .card .pr').first().textContent()),'not UGX'));
await S('banner has 5 slides',async()=>must(await p.locator('.sl').count()===5,'slides'));
await S('every category has 2-5 items and filters',async()=>{const n=await p.evaluate(()=>CATS.length);await p.evaluate(()=>go('cats'));for(let i=0;i<n;i++){await p.locator('.tile').nth(i).click();const c=await p.locator('#cres .card').count();must(c>=2&&c<=5,'category '+i+' has '+c);const chips=await p.locator('.fc').count();for(let k=1;k<chips-1;k++){await p.locator('.fc').nth(k).click();await p.evaluate(()=>{FL.sel={};OPENF='';catView()})}}});
// ---- guest gate + signup
await S('guest gate',async()=>{await p.evaluate(()=>open('h'));await p.click('#callb');await on('#auth')});
await S('password eye',async()=>{await p.evaluate(()=>openAuth('login'));await p.click('.eye');must(await p.getAttribute('#x_pw','type')==='text','eye');await p.click('.eye')});
await S('sign-up form is email, shop name, phone, password only (no Google)',async()=>{await p.evaluate(()=>openAuth('signup'));const t=await p.textContent('#auth');must(!/Google/i.test(t),'Google option still shown');for(const id of ['#x_e','#x_s','#x_p','#x_pw','#x_pc'])must(await p.locator(id).count()===1,id+' missing')});
await S('signup',async()=>{await p.evaluate(()=>openAuth('signup'));await p.fill('#x_e','seller@mail.com');await p.fill('#x_s','Kato Shop');await p.fill('#x_p','0700123456');await p.fill('#x_pw','secret1');await p.fill('#x_pc','secret1');await p.click('[data-au="signup2"]');await p.waitForTimeout(500);await on('#home')});
// ---- plans in UGX
await S('plans in UGX with 25% yearly saving',async()=>{await p.evaluate(()=>openPg('plans'));let t=await p.textContent('#pgb');for(const x of ['15,000','25,000','35,000','Blue Starter','Green Booster','Gold Elite'])must(t.includes(x),'missing '+x);await p.click('[data-cy="y"]');t=await p.textContent('#pgb');for(const x of ['135,000','225,000','315,000','25%'])must(t.includes(x),'yearly missing '+x)});
// ---- post ads: unlimited, review, duplicate photo
const A=await png(64,"var g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,'#f00');g.addColorStop(1,'#00f');x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle='#fff';x.fillRect(8,8,24,24)");
const C=await png(64,"x.fillStyle='#2a2';x.fillRect(0,0,64,64);x.fillStyle='#000';x.beginPath();x.arc(32,32,20,0,7);x.fill();x.fillStyle='#fc0';x.fillRect(0,50,64,14)");
const post=async(buf,name)=>{await p.evaluate(()=>openPg('post'));await p.setInputFiles('#pf',{name:'a.png',mimeType:'image/png',buffer:buf});await p.waitForTimeout(500);if(name){await p.fill('#pnm',name);await p.fill('#pp2','370000');await p.click('[data-post]');await p.waitForTimeout(300)}return p.locator('#prev img').count()};
await S('post ad goes to review',async()=>{await post(A,'Phone A');must(await p.evaluate(()=>P[OWN[OWN.length-1]].s)==='review','not in review')});
await S('duplicate photo rejected',async()=>must(await post(A)===0,'duplicate accepted'));
await S('free tier has no ad limit',async()=>{for(let i=0;i<7;i++){const c=await png(64,`x.fillStyle='hsl(${i*50} 70% 50%)';x.fillRect(0,0,64,64);x.fillStyle='#fff';x.fillRect(${i*6},${i*3},20,${10+i*4})`);await post(c,'Bulk '+i)}must(await p.evaluate(()=>mine().length)>6,'limit hit')});
await S('user becomes a seller',async()=>must(await p.evaluate(()=>ACC.seller===1),'not seller'));
// ---- subscribe, tick, boost, expiry
await S('subscribe gold shows tick and boost',async()=>{await p.evaluate(()=>openPg('plans'));await p.click('[data-sub="gold"]');await p.waitForTimeout(300);must(await p.evaluate(()=>planOf(ACC)==='gold'&&ACC.exp>Date.now()),'plan not active');must(await p.evaluate(()=>SUBS.length===1&&SUBS[0].amt===315000&&SUBS[0].cyc==='y'),'yearly payment not recorded in UGX')});
await S('tick on product detail seller',async()=>{await p.evaluate(()=>{const k=OWN[OWN.length-1];P[k].s='online';refresh();open(k)});must(await p.locator('.seller .bdg.gold').count()===1,'no gold tick')});
await S('gold ads rank first',async()=>{const top=await p.evaluate(()=>{const ks=Object.keys(P).filter(k=>P[k].s==='online'||!P[k].s).sort((a,b)=>P[b].pop-P[a].pop);return planOf(sellerOf(ks[0]))});must(top==='gold','top is '+top)});
await S('expiry removes privileges',async()=>{await p.evaluate(()=>{ACC.exp=Date.now()-1;chkExp()});must(await p.evaluate(()=>planOf(ACC)===''&&USER.plan===''),'plan not removed');await p.evaluate(()=>open(OWN[OWN.length-1]));must(await p.locator('.seller .bdg').count()===0,'tick still shown')});
// ---- auto-publish after 1 hour
await S('auto-publish after 1 hour',async()=>{await post(await png(64,"x.fillStyle='#08f';x.fillRect(0,0,64,64);x.fillStyle='#f80';x.fillRect(32,0,32,32);x.fillStyle='#000';x.fillRect(0,40,64,8)"),'Wait Ad');const k=await p.evaluate(()=>OWN[OWN.length-1]);await p.evaluate(k=>{P[k].t=Date.now()-3600001;autoPub()},k);must(await p.evaluate(k=>P[k].s==='online'&&P[k].auto===1,k),'not auto-published')});
// ---- admin
if(EM&&PW){
await S('wrong admin password rejected',async()=>{await p.evaluate(()=>{logout();openAuth('login')});await p.fill('#x_e',EM);await p.fill('#x_pw','wrong-pass');await p.click('[data-au="dologin"]');await p.waitForTimeout(400);must(!await p.locator('#admin.on').count(),'opened')});
await S('admin login opens admin only',async()=>{await p.fill('#x_pw',PW);await p.click('[data-au="dologin"]');await p.waitForTimeout(500);await on('#admin');must(!await p.locator('.nav').isVisible(),'nav visible');await p.evaluate(()=>go('home'));await on('#admin')});
await S('weekly charts and subscription-only stats',async()=>{const h=await p.innerHTML('#admin');must((h.match(/<svg/g)||[]).length>=3,'charts missing');const t=await p.textContent('#admin');must(/Subscription profit/.test(t)&&!/Sales value/.test(t),'wrong stats')});
await S('admin opens ad details and approves',async()=>{await p.click('[data-at="ads"]');await p.evaluate(()=>{const k=OWN.find(k=>P[k].s==='online');P[k].s='review';P[k].t=Date.now();refresh();admView()});await p.locator('.ad [data-aa^="o:"]').first().click();must(/Auto-publish|published automatically/.test(await p.textContent('#admin')),'no countdown');await p.click('[data-aa^="ok:"]');await p.waitForTimeout(200)});
await S('users tab shows sellers and can suspend',async()=>{await p.click('[data-at="usr"]');must((await p.textContent('#admin')).includes('Seller'),'no seller chip');await p.locator('[data-au2^="s:"]').first().click()});
await S('revenue tab in UGX',async()=>{await p.click('[data-at="rev"]');must(/USh/.test(await p.textContent('#admin')),'not UGX')});
await S('settings tab',async()=>{await p.click('[data-at="set"]');await p.fill('[data-cfg="rmin"]','30');await p.locator('[data-cfg="rmin"]').blur();must(await p.evaluate(()=>CFG.rmin)===30,'rmin')});
}else console.log('ADMIN_EMAIL/ADMIN_PASSWORD not set: admin steps skipped');
console.log(ok+' checks passed');
if(errs.length){console.error('FAILURES:\n'+errs.join('\n'));process.exit(1)}console.log('ALL GOOD (local mode)');await b.close();srv.close()})();
