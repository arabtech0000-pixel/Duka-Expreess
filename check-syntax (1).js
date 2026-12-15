// Extracts the inline <script> from index.html and syntax-checks it.
const fs=require('fs'),cp=require('child_process');
const html=fs.readFileSync(process.argv[2]||'www/index.html','utf8');
const m=html.match(/<script>([\s\S]*?)<\/script>/);
if(!m){console.error('No inline script found');process.exit(1)}
fs.writeFileSync('/tmp/app.js',m[1]);
const r=cp.spawnSync('node',['--check','/tmp/app.js'],{stdio:'inherit'});
if(r.status!==0)process.exit(1);
if(process.env.ADMIN_PASSWORD&&html.includes(process.env.ADMIN_PASSWORD)){console.error('Admin password found in source!');process.exit(1)}
console.log('Syntax OK, no plaintext admin password in source');
