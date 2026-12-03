import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import handler from '../api/admin.js';
import content from '../api/content.js';
import page from '../api/page.js';
import {loginPage, adminPage} from '../lib/admin-page.js';
function response(){return {statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},status(v){this.statusCode=v;return this},json(v){this.body=v;return this},send(v){this.body=v;return this}}}
process.env.SUPABASE_URL='https://example.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY='test-public-key';
test('public output excludes original admin file and local env',()=>{execFileSync('node',['scripts/build.mjs']);assert.equal(existsSync('public/admin.html'),false);assert.equal(existsSync('public/.env'),false);assert.equal(existsSync('public/index.html'),true);assert.equal(existsSync('public/data.js'),false);assert.match(readFileSync('index.html','utf8'),/script\.js/)});
test('anonymous administrative API request is unauthorized',async()=>{const res=response();await handler({method:'GET',query:{action:'list',type:'projects'},headers:{}},res);assert.equal(res.statusCode,401)});
test('anonymous admin page displays login only',async()=>{const res=response();await page({method:'GET',query:{},headers:{}},res);assert.equal(res.statusCode,200);assert.match(res.body,/تسجيل الدخول/);assert.doesNotMatch(res.body,/حفظ العنصر/)});
test('state-changing request with foreign origin is rejected',async()=>{const res=response();await handler({method:'POST',query:{action:'login'},headers:{origin:'https://attacker.example',host:'preview.example'},body:{}},res);assert.equal(res.statusCode,403)});
test('content API rejects unsupported methods',async()=>{const res=response();await content({method:'POST'},res);assert.equal(res.statusCode,405)});

test('embedded administration scripts parse',()=>{for(const html of [loginPage,adminPage]){const m=html.match(/<script>([\s\S]*)<\/script>/);assert.ok(m);assert.doesNotThrow(()=>new Function(m[1]));}});

test('non-owner with a valid session receives 403, without management HTML',async()=>{
  const now=Math.floor(Date.now()/1000), jwt='eyJhbGciOiJub25lIn0.'+Buffer.from(JSON.stringify({iat:now,exp:now+900,sub:'nonowner'})).toString('base64url')+'.sig';
  const old=globalThis.fetch;
  globalThis.fetch=async (u,options)=>{const url=String(u);if(url.includes('/auth/v1/user'))return new Response(JSON.stringify({id:'nonowner',email:'test@example.invalid',aud:'authenticated'}),{status:200,headers:{'Content-Type':'application/json'}});if(url.includes('/rest/v1/rpc/is_portfolio_owner'))return new Response('false',{status:200,headers:{'Content-Type':'application/json'}});throw Error('Unexpected request '+url)};
  try{const res=response();await page({method:'GET',query:{},headers:{cookie:'portfolio_session='+jwt}},res);assert.equal(res.statusCode,403);assert.doesNotMatch(String(res.body),/حفظ العنصر/)}finally{globalThis.fetch=old}
});
test('expired session is refused before accessing backend',async()=>{
  const now=Math.floor(Date.now()/1000),jwt='e30.'+Buffer.from(JSON.stringify({iat:now-901,exp:now-1})).toString('base64url')+'.sig';const res=response();await handler({method:'GET',query:{action:'list',type:'projects'},headers:{cookie:'portfolio_session='+jwt}},res);assert.equal(res.statusCode,401);
});

test('owner login sets an HttpOnly secure cookie and never returns refresh tokens',async()=>{
 const now=Math.floor(Date.now()/1000),jwt='eyJhbGciOiJub25lIn0.'+Buffer.from(JSON.stringify({iat:now,exp:now+900,sub:'owner'})).toString('base64url')+'.sig',old=globalThis.fetch;
 globalThis.fetch=async u=>{const url=String(u);if(url.includes('/auth/v1/token'))return new Response(JSON.stringify({access_token:jwt,token_type:'bearer',expires_in:900,expires_at:now+900,refresh_token:'dummy-refresh',user:{id:'owner',email:'owner@example.invalid',aud:'authenticated'}}),{status:200,headers:{'Content-Type':'application/json'}});if(url.includes('/rest/v1/rpc/is_portfolio_owner'))return new Response('true',{status:200,headers:{'Content-Type':'application/json'}});throw Error('Unexpected request '+url)};
 try{const res=response();await handler({method:'POST',query:{action:'login'},headers:{origin:'https://preview.example',host:'preview.example'},body:{email:'owner@example.invalid',password:'dummy-password'}},res);assert.equal(res.statusCode,200);assert.match(res.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict/);assert.doesNotMatch(JSON.stringify(res.body),/dummy-refresh/)}finally{globalThis.fetch=old}
});

test('project save stores an optional project_url through the server',async()=>{
 const now=Math.floor(Date.now()/1000),jwt='eyJhbGciOiJub25lIn0.'+Buffer.from(JSON.stringify({iat:now,exp:now+900,sub:'owner'})).toString('base64url')+'.sig',old=globalThis.fetch;let sent;
 globalThis.fetch=async (u,opt={})=>{const url=String(u);if(url.includes('/auth/v1/user'))return new Response(JSON.stringify({id:'owner',aud:'authenticated'}),{status:200,headers:{'Content-Type':'application/json'}});if(url.includes('/rest/v1/rpc/is_portfolio_owner'))return new Response('true',{status:200,headers:{'Content-Type':'application/json'}});if(url.includes('/rest/v1/projects')){sent=JSON.parse(opt.body);return new Response(JSON.stringify([sent]),{status:201,headers:{'Content-Type':'application/json'}})}throw Error('Unexpected request '+url)};
 try{const res=response();await handler({method:'POST',query:{action:'save',type:'projects'},headers:{origin:'https://preview.example',host:'preview.example',cookie:'portfolio_session='+jwt},body:{id:'p1',title:'Project',description:'Description',project_url:'https://example.org/demo'}},res);assert.equal(res.statusCode,200);assert.equal(sent.project_url,'https://example.org/demo')}finally{globalThis.fetch=old}
});
