const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createAccessControl } = require('../access-control.cjs');

test('server auth is pinned and fails closed for forged cookies, origins, redirects and outages', async () => {
  let host;
  const server=http.createServer((req,res)=>{
    host=req.headers['x-forwarded-host'];
    if(req.headers.cookie==='session=valid') {res.setHeader('X-Auth-Status','authenticated');res.end('OK');}
    else if(req.headers.cookie==='session=html') res.end('login page');
    else {res.writeHead(302,{Location:'/login'});res.end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const authorize=createAccessControl({authUrl:`http://127.0.0.1:${server.address().port}/auth/verify`,origin:'https://example.ktizo.io',timeoutMs:100});
  const req=(headers)=>({url:'/api/private',method:'POST',headers});
  assert.equal(await authorize(req({'x-auth-status':'authenticated'})),false);
  assert.equal(await authorize(req({cookie:'session=bad'})),false);
  assert.equal(await authorize(req({cookie:'session=html'})),false);
  assert.equal(await authorize(req({cookie:'session=valid',origin:'https://tensor.ktizo.io'})),false);
  assert.equal(await authorize(req({cookie:'session=valid','x-forwarded-host':'ktizo.io'})),true);
  assert.equal(host,'example.ktizo.io');
  server.closeAllConnections(); await new Promise(r=>server.close(r));
  assert.equal(await authorize(req({cookie:'session=valid'})),false);
});
