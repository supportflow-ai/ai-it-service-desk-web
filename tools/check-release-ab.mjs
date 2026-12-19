// Máy chủ thử chỉ lắng nghe loopback, dùng chứng thư tạm riêng cho *.test.
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const [a, b, keyPath, certPath] = process.argv.slice(2);
if (!a || !b || !keyPath || !certPath) {
  throw new Error('Cần hai tiền tố thư mục bản A và B, đường dẫn khóa và chứng thư thử.');
}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function load(target,prefix) {
  const root=path.resolve(prefix+target);
  const meta=JSON.parse(fs.readFileSync(path.join(root,'provenance.json')));
  const raw=fs.readFileSync(path.join(root,'manifest.json'));
  assert.equal(sha(raw),meta.manifest_sha256);
  assert.equal(meta.target,target);
  const files=new Map();
  for(const [file,hash] of Object.entries(JSON.parse(raw))) {
    assert(!path.isAbsolute(file) && !file.includes('..') && !file.includes('\\'));
    const data=fs.readFileSync(path.join(root,file));
    assert.equal(sha(data),hash);
    files.set(file.replace(/^output\/static\//,''),data);
  }
  const headers=JSON.parse(files.get('output/config.json')).routes[0].headers;
  const chunks=[...files.keys()].filter(f=>f.includes('KnowledgeAdminPage-') ||
      (f.endsWith('.js') && files.get(f).includes(' as WorkspaceTriagePanel')));
  assert.equal(chunks.length,2);
  assert.equal(meta.base,'https://assets.'+target+'.test/'+meta.sha+'-'+meta.run_id+'-'+meta.attempt+'/');
  return {files,chunks,headers,meta};
}
async function run(target) {
  const versions=[load(target,a),load(target,b)];
  const alias=target+'.test',cdn='assets.'+alias;
  const key=fs.readFileSync(keyPath);
  const cert=fs.readFileSync(certPath);
  const spki=crypto.createHash('sha256').update(crypto.createPublicKey(key).export({type:'spki',format:'der'})).digest('base64');
  let active=versions[0];
  const server=https.createServer({key,cert},(req,res)=>{
    const host=req.headers.host;
    if(host===alias){
      if(req.url==='/favicon.svg') {res.writeHead(204);res.end();return}
      res.writeHead(200,{...active.headers,'Content-Type':'text/html','Cache-Control':'no-store'});
      res.end(active.files.get('index.html'));return;
    }
    if(host===cdn) for(const v of versions){
      const prefix=new URL(v.meta.base).pathname;
      if(!req.url.startsWith(prefix))continue;
      const f=req.url.slice(prefix.length);
      if(!v.files.has(f))break;
      const mime={js:'application/javascript',css:'text/css',woff2:'font/woff2',woff:'font/woff',svg:'image/svg+xml'}[f.split('.').pop()];
      res.writeHead(200,{'Content-Type':mime||'application/octet-stream','Access-Control-Allow-Origin':'https://'+alias,
        'Cache-Control':'public, max-age=31536000, immutable'});
      res.end(v.files.get(f));return;
    }
    res.writeHead(404);res.end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  let browser;
  try {
    browser=await chromium.launch({args:['--no-proxy-server','--disable-background-networking',
        '--ignore-certificate-errors-spki-list='+spki,
        '--host-resolver-rules=MAP '+alias+' 127.0.0.1:'+port+', MAP '+cdn+' 127.0.0.1:'+port+', MAP * ~NOTFOUND']});
    for(const [source,dest] of [[versions[0],versions[1]],[versions[1],versions[0]]]){
      assert.equal(active,source);
      const page=await browser.newPage({serviceWorkers:'block'});
      const seen=new Set();
      page.on('request',r=>seen.add(r.url()));
      const response=await page.goto('https://'+alias+'/login');
      assert.equal(sha(await response.body()),sha(source.files.get('index.html')));
      const field=page.getByLabel('Email',{exact:true});
      const draft='p0-'+crypto.randomUUID()+'@example.test';
      await field.fill(draft,{timeout:8000});
      active=dest;
      const fresh=await browser.newPage();
      const next=await fresh.goto('https://'+alias+'/login');
      assert.equal(sha(await next.body()),sha(dest.files.get('index.html')));
      await fresh.close();
      for(const f of source.chunks){
        assert(!dest.files.has(f),'Chunk trùng giữa hai build');
        const url=source.meta.base+f;
        assert(!seen.has(url),'Chunk đã được tải');
        const [reply,exports]=await Promise.all([page.waitForResponse(r=>r.url()===url,{timeout:8000}),
          page.evaluate(async u=>Object.keys(await import(u)),url)]);
        assert.equal(reply.status(),200);
        assert.match(reply.headers()['content-type'],/javascript/);
        assert.equal(sha(await reply.body()),sha(source.files.get(f)));
        assert(exports.length);
        console.log(target,source.meta.run_id,'->',dest.meta.run_id,f,'OK');
      }
      assert.equal(await field.inputValue(),draft);
      await field.press('End');
      await field.press('1');
      assert.equal(await field.inputValue(),draft+'1');
      console.log(target,'input preserved');
      await page.close();
    }
  }finally{
    if(browser)await browser.close();
    server.closeAllConnections();
    server.close();
  }
}
(async()=>{for(const target of ['staging','production'])await run(target)})().catch(e=>{console.error(e);process.exitCode=1});
