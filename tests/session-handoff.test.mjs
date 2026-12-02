import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const context={URLSearchParams};vm.runInNewContext(fs.readFileSync('session-handoff.js','utf8'),context);
const restore=context.restoreTimesheetSession;
function fixture(hash){const calls=[];return {calls,location:{hash,pathname:'/',search:'?report=week'},history:{state:{},replaceState(...args){calls.push(['clear',args[2]]);}},auth:{async setSession(pair){calls.push(['set',pair]);return {data:{session:{user:{id:'employee'}}}};},async getSession(){calls.push(['get']);return {data:{session:null}};}}};}
test('handoff clears credentials before restoring and does not read an unrelated stored session',async()=>{const f=fixture('#access_token=test-access&refresh_token=test-refresh');const s=await restore(f.auth,f.location,f.history);assert.equal(s.user.id,'employee');assert.deepEqual(f.calls.map(c=>c[0]),['clear','set']);assert.equal(f.calls[0][1],'/?report=week');assert.equal(f.calls[1][1].refresh_token,'test-refresh');});
test('existing session is reused without a handoff',async()=>{const f=fixture('');f.auth.getSession=async()=>({data:{session:{user:{id:'existing'}}}});assert.equal((await restore(f.auth,f.location,f.history)).user.id,'existing');assert.equal(f.calls.length,0);});
test('incomplete or rejected handoff fails closed with sanitized errors',async()=>{for(const hash of ['#access_token=test-access','#access_token=test-access&refresh_token=test-refresh']){const f=fixture(hash);f.auth.setSession=async()=>({error:{message:'secret detail'}});await assert.rejects(restore(f.auth,f.location,f.history),/session_handoff_failed/);assert.equal(f.calls[0][0],'clear');assert.ok(!f.calls.some(c=>c[0]==='get'));}});
test('Timesheet initializes the explicit handoff before boot and its inline scripts parse',()=>{const html=fs.readFileSync('index.html','utf8');for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);assert.ok(html.includes('detectSessionInUrl:false'));assert.ok(html.includes('await restoreTimesheetSession(sb.auth,window.location,window.history)'));});
