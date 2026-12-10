import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync('index.html','utf8');
const script=html.match(/async function submitReview\([\s\S]*?\n\}/)[0];
function fixture({fail=false,prior=[],readback=true}={}){
 const calls=[],feedback={},top={},buttons=[{},{}];const ctx={reviewBusy:false,reviewable:['employee'],reviewEvents:prior,reviewFeedback:new Map(),msg:(el,text,ok)=>Object.assign(el,{text,ok}),$:()=>top,renderReviews(){},sb:{rpc:async(name,body)=>{calls.push({name,body});assert.ok(buttons.every(b=>b.disabled));return fail?{error:{message:'timesheet_changed'}}:{data:{id:'event-id',action:body.p_action}}}},loadReviews:async()=>{if(readback){ctx.reviewEvents=[...prior,{profileId:'employee',month:'2026-11',action:calls.at(-1).body.p_action,comment:calls.at(-1).body.p_comment}];}return readback},Error};
 vm.runInNewContext(script,ctx);
 return {calls,feedback,top,buttons,ctx,run:(action,comment='',approvedConfirmed=false)=>ctx.submitReview('employee','2026-11',action,comment,[],{feedback,actions:{querySelectorAll:()=>buttons},approvedConfirmed})};
}
test('review buttons show local validation rather than silently failing or using browser confirm',async()=>{const f=fixture();await f.run('reject');assert.match(f.feedback.text,/Enter a comment/);await f.run('approve');assert.match(f.feedback.text,/Check the approval/);assert.equal(f.calls.length,0);assert.doesNotMatch(script,/window.confirm/);});
test('approve, reject, comment submit exact RPC, disable during request and show verified feedback',async()=>{for(const action of ['approve','reject','comment']){const f=fixture();await f.run(action,'Reviewed',true);assert.equal(f.calls.length,1);assert.equal(f.calls[0].name,'timesheet_review_month');assert.equal(f.calls[0].body.p_action,action);assert.equal(f.calls[0].body.p_start,'2026-11-01');assert.equal(f.ctx.reviewFeedback.get('employee:2026-11').ok,true);assert.match(f.ctx.reviewFeedback.get('employee:2026-11').text,/Approved|Rejected|Comment saved/);assert.ok(f.buttons.every(b=>!b.disabled));}});
test('server errors appear in clicked card and failed readback does not retry',async()=>{const f=fixture({fail:true});await f.run('comment','note');assert.match(f.feedback.text,/Timesheet changed/);const g=fixture({readback:false});await g.run('comment','note');assert.match(g.feedback.text,/Refresh the page/);assert.equal(g.calls.length,1);});
