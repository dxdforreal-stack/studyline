'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
let createStudylineServer;
test.before(async()=>{({createStudylineServer}=await import(pathToFileURL(path.join(root,'server.mjs'))))});
function response(){return {status:0,headers:{},body:'',writeHead(status,headers){this.status=status;this.headers=headers},end(body=''){this.body=body}}}
async function request(server,method,url,body){const req={method,url,on(){},async *[Symbol.asyncIterator](){if(body)yield Buffer.from(JSON.stringify(body))}};const res=response();await server.listeners('request')[0](req,res);return res}

test('server exposes local desktop metadata and secure headers',async()=>{
  const server=createStudylineServer({root,env:{},desktop:true});
  const app=await request(server,'GET','/');assert.equal(app.status,200);assert.match(app.headers['Content-Security-Policy'],/object-src 'none'/);
  const desktop=await request(server,'GET','/api/desktop-info');assert.deepEqual(JSON.parse(desktop.body),{desktop:true,version:'7.0.0'});
  const config=await request(server,'GET','/api/ai-config');assert.deepEqual(JSON.parse(config.body),{configured:false,model:null,provider:null});
});

test('remote AI proxy fails closed without secure server-side configuration',async()=>{
  const server=createStudylineServer({root,env:{}});
  const result=await request(server,'POST','/api/ai-chat',{messages:[{role:'user',content:'hi'}]});assert.equal(result.status,503);assert.match(JSON.parse(result.body).error,/not configured/i);
  const insecure=createStudylineServer({root,env:{STUDYLINE_AI_BASE_URL:'http://provider.example/v1',STUDYLINE_AI_API_KEY:'secret',STUDYLINE_AI_MODEL:'model'}});
  const status=await request(insecure,'GET','/api/ai-config');assert.equal(JSON.parse(status.body).configured,false);
});
