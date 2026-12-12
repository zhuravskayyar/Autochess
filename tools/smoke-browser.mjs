import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]),{chromium}=await import(pathToFileURL(process.argv[3]).href);
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css'};
const server=http.createServer(async(req,res)=>{try{let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+path.sep)&&p!==root)throw Error('path');if(p===root||p.endsWith('/'))p=path.join(p,'index.html');const b=await fs.readFile(p);res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;try{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.stack);});
 page.on('console',m=>{if(m.type()==='error')console.error('BROWSER',m.text().slice(0,1000));});
 page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 try{await page.waitForFunction(()=>window.__ac?.ready&&window.__ac.frames>=2,{},{timeout:90000});}catch(e){console.error('Boot state',await page.locator('#bootText').textContent(),errors);throw e;}
 const result=await page.evaluate(()=>({frames:__ac.frames,shop:__ac.state.shop.filter(Boolean).length,phase:__ac.state.phase,roster:document.querySelectorAll('#roster .rankrow').length,canvas:document.querySelector('#c').width}));
 console.log('CHEES browser smoke',JSON.stringify(result));if(errors.length||result.shop<1||result.roster!==8||result.canvas<100)throw Error('Browser boot invalid: '+JSON.stringify({result,errors}));
 await page.screenshot({path:'/tmp/chees-startup.png'});
 await page.locator('#shop button.card').first().click();await page.waitForFunction(()=>__ac.state.units.length>0,{},{timeout:10000});
 if(errors.length)throw Error(errors.join('\n'));console.log('CHEES purchase smoke passed');
}finally{await browser?.close();server.close();}
