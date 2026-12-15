// Tiny static server so the tests run the app over http://localhost (like GitHub Pages / the Android app).
const http=require('http'),fs=require('fs'),path=require('path');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png'};
module.exports=(dir)=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(dir,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){a.statusCode=404;a.end('nf');return}a.setHeader('content-type',T[path.extname(f)]||'text/plain');a.end(d)})}).listen(0,()=>r({url:'http://localhost:'+s.address().port+'/',close:()=>s.close()}))});
