/* Same-origin static app and optional localhost AI proxy, also reused by Electron. */
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const projectRoot=__dirname;
const staticFiles = new Map([
  ['/','index.html'], ['/index.html','index.html'], ['/style.css','style.css'],
  ['/app.js','app.js'], ['/schedule-data.js','schedule-data.js'], ['/schedule.json','schedule.json'], ['/scheduler.js','scheduler.js'], ['/academics.js','academics.js'],
  ['/ai.js','ai.js'], ['/tutor.js','tutor.js']
]);
function send(res,status,payload,type='application/json; charset=utf-8') {
  res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
  res.end(type.startsWith('application/json')?JSON.stringify(payload):payload);
}
async function readBody(req,limit=1_000_000) {
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>limit)throw new Error('Request is too large.');chunks.push(chunk)}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function isLoopback(hostname){return ['localhost','127.0.0.1','[::1]'].includes(hostname)}
function configFrom(env){
  const baseUrl=String(env.STUDYLINE_AI_BASE_URL||'').trim(),apiKey=String(env.STUDYLINE_AI_API_KEY||'').trim(),model=String(env.STUDYLINE_AI_MODEL||'').trim();
  let valid=false;
  try{const u=new URL(baseUrl);valid=Boolean(model&&!u.username&&!u.password&&!u.search&&!u.hash&&(isLoopback(u.hostname)||(u.protocol==='https:'&&Boolean(apiKey))))}catch{}
  return {baseUrl,apiKey,model,configured:valid};
}
function createStudylineServer({root=projectRoot,host='127.0.0.1',port=4173,env=process.env,desktop=false}={}) {
  const handler=async(req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1');
    if(req.method==='GET'&&url.pathname==='/api/desktop-info'){send(res,200,{desktop:desktop===true,version:'7.0.0'});return;}
    if(req.method==='GET'&&url.pathname==='/api/ai-config'){
      const cfg=configFrom(env);send(res,200,{configured:cfg.configured,model:cfg.configured?cfg.model:null,provider:cfg.configured?'secure local proxy':null});return;
    }
    if(req.method==='POST'&&url.pathname==='/api/ai-chat'){
      const cfg=configFrom(env);
      if(!cfg.configured){send(res,503,{error:'Secure AI proxy is not configured. Set STUDYLINE_AI_BASE_URL, STUDYLINE_AI_MODEL and STUDYLINE_AI_API_KEY (unless using a local endpoint).'});return;}
      let body;try{body=await readBody(req)}catch(e){send(res,400,{error:e.message||'Invalid JSON request.'});return;}
      if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>80||body.messages.some(m=>!['system','user','assistant'].includes(m?.role)||typeof m.content!=='string'||m.content.length>30000)){
        send(res,400,{error:'Messages must be a valid list of up to 80 chat turns (30,000 characters each).'});return;
      }
      const controller=new AbortController();res.on('close',()=>{if(!res.writableEnded)controller.abort()});
      try{
        const upstream=new URL(cfg.baseUrl),local=isLoopback(upstream.hostname);
        if((!local&&upstream.protocol!=='https:')||(!local&&!cfg.apiKey)||upstream.username||upstream.password)throw new Error('Remote proxy must use HTTPS and a server-side API key.');
        const response=await fetch(cfg.baseUrl.replace(/\/$/,'')+'/chat/completions',{
          method:'POST',headers:{'Content-Type':'application/json',...(cfg.apiKey?{Authorization:`Bearer ${cfg.apiKey}`}:{})},
          body:JSON.stringify({model:cfg.model,messages:body.messages,temperature:body.temperature,max_tokens:body.max_tokens,stream:false}),signal:controller.signal
        });
        const text=await response.text();
        if(!response.ok){send(res,response.status,{error:`Upstream AI request failed (${response.status}).`,detail:text.slice(0,1200)});return;}
        if(Buffer.byteLength(text)>1_000_000){send(res,502,{error:'AI provider response exceeded the 1 MB limit.'});return;}
        send(res,200,text,'application/json; charset=utf-8');
      }catch(e){if(!res.writableEnded)send(res,502,{error:e.name==='AbortError'?'Request cancelled.':'Unable to reach the AI provider.',detail:e.message});}
      return;
    }
    if(req.method!=='GET'||!staticFiles.has(url.pathname)){send(res,404,{error:'Not found.'});return;}
    try{
      const file=staticFiles.get(url.pathname),content=await fs.readFile(path.join(root,file));
      const type=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.json')?'application/json; charset=utf-8':'text/javascript; charset=utf-8';
      res.writeHead(200,{
        'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' http://localhost:* http://127.0.0.1:* http://[::1]:*; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
      });res.end(content);
    }catch{send(res,500,{error:'Could not load Studyline file.'});}
  };
  return http.createServer(handler);
}

module.exports={createStudylineServer,isAIConfigured:env=>configFrom(env||process.env).configured};
if(require.main===module){const host='127.0.0.1',port=Number(process.env.STUDYLINE_PORT||4173),server=createStudylineServer({host,port});server.listen(port,host,()=>console.log(`Studyline available at http://${host}:${port}${configFrom(process.env).configured?' · AI proxy configured':' · AI not configured'}`));}
