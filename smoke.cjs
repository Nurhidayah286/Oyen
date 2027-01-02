const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const puppeteer=require('puppeteer');
const http=require('node:http');
const base='http://127.0.0.1:18762';
let browser,server,received;
const mock=http.createServer(async(req,res)=>{
 let body=''; for await(const chunk of req) body+=chunk;
 received=JSON.parse(body);
 if(received.messages.at(-1).content.startsWith('offline')){
   res.writeHead(401,{'content-type':'application/json'});
   return res.end(JSON.stringify({error:{message:'unauthorized'}}));
 }
 res.setHeader('content-type','application/json');
 res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({response:'Hai dari Oyen!'})}}]}));
});
async function run(){
 await new Promise(resolve=>mock.listen(18763,'127.0.0.1',resolve));
 server=spawn(process.execPath,['dist/index.js'],{env:{...process.env,PORT:'18762',HOST:'127.0.0.1',NODE_ENV:'production',AI_PROVIDER:'openai',OPENAI_API_KEY:'test-only',OPENAI_BASE_URL:'http://127.0.0.1:18763/v1'},stdio:['ignore','ignore','pipe']});
 server.stderr.on('data',b=>console.log(String(b).slice(0,180)));
 for(let i=0;i<60;i++){
   if(server.exitCode!==null)throw Error('Server exited');
   if(await fetch(base).catch(()=>null))break;
   await new Promise(resolve=>setTimeout(resolve,150));
 }
 browser=await puppeteer.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 for(const [width,height,code] of [[778,1208,0],[1920,1080,0],[1366,768,0],[360,640,1],[390,844,2],[320,568,3],[375,667,4]]){
 const p=await browser.newPage();p.setDefaultTimeout(4500);
 await p.setViewport({width,height});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setRequestInterception(true);
 const sizes=[];
 p.on('request',r=>{
   if(!r.url().startsWith(base+'/api/landmarks?'))return;
   const q=new URL(r.url()).searchParams;
   sizes.push(['lat','lng'].map(axis=>q.get('northEast['+axis+']')-q.get('southWest['+axis+']')));
 });
 p.on('request',r=>r.url().startsWith(base+'/api/landmarks')?r.respond({contentType:'application/json',body:'[]'}):r.url().startsWith(base)?r.continue():r.abort());
 await p.evaluateOnNewDocument(code=>Object.defineProperty(navigator,'geolocation',{value:code===4?undefined:{getCurrentPosition(ok,fail){code?fail({code}):ok({coords:{latitude:5.41234,longitude:100.33234}})}}}),code);
 await p.goto(base);
 await p.waitForSelector('main h1');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.click('main section button');
 await p.waitForSelector('.leaflet-container');
 assert.equal(await p.$('[aria-label="Get my location"],[aria-label="Zoom in"],[aria-label="Zoom out"],[title="View your favorite landmarks"]'),null);
 if(!code)await p.waitForSelector('.leaflet-overlay-pane path');
 else await p.waitForFunction(t=>document.body.innerText.includes(t),{},['','Location blocked','Location unavailable','Location timed out','does not support'][code]);
 await p.click('[aria-label="Chat with Oyen"]');
 const field='[placeholder^="Tanya"]';
 await p.waitForSelector(field);
 assert(await p.$eval(field,e=>e.getBoundingClientRect().bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth));
 await p.type(field,'Apa khabar?');await p.keyboard.press('Enter');
 await p.waitForFunction(()=>document.body.innerText.includes('Hai dari Oyen!'));
 assert.equal(JSON.stringify(received).includes('5.41, 100.33'),!code);
 if(!code){
   await p.type(field,'offline');await p.keyboard.press('Enter');
   await p.waitForFunction(()=>document.body.innerText.includes('Chat Oyen'));
 }
 assert(sizes.length && sizes.every(([lat,lng])=>lat>0 && lat<=0.35 && lng>0 && lng<=0.45));
 assert.deepEqual(errors,[]);
 console.log('PASS',width,height,code);await p.close();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill();mock.close()});
