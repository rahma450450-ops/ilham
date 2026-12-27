// Static server + frame sink. node tools/server.mjs <workdir> <port>
import http from 'http'; import fs from 'fs'; import path from 'path';
const [,, W, port='8123'] = process.argv;
const types={'.js':'text/javascript','.html':'text/html','.json':'application/json'};
http.createServer((q,r)=>{
  const u=new URL(q.url,'http://x'); const p=path.join(W,path.normalize(decodeURIComponent(u.pathname)));
  if(q.method==='POST'){ const b=[]; q.on('data',d=>b.push(d)); q.on('end',()=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,Buffer.concat(b));r.end('ok');}); return; }
  fs.readFile(p,(e,d)=>{ if(e){r.statusCode=404;return r.end();} r.setHeader('content-type',types[path.extname(p)]||'application/octet-stream'); r.end(d); });
}).listen(+port,'127.0.0.1');
