const test=require('node:test');
const assert=require('node:assert/strict');
const {context}=require('../xp-capture.js');

const scope={twitchUserId:'account-a',leagueId:'league-x'};
const input={summary:{level:10,xp:{total:34},subscriptionTier:1}};
const snapshot={id:'character-a',...scope,...input.summary};
function stats(days,extra={}){
  return {userId:scope.twitchUserId,league:{...scope,watchStreak:days,...extra},lifetime:{watchStreakLongest:77}};
}
function entry(path,data,sec=1,base64=false){
  const text=JSON.stringify(data);
  return {startedDateTime:'2026-01-01T00:00:0'+sec+'Z',
    request:{method:'GET',url:'https://potc.quin69.tv/api/v1/'+path},
    response:{status:200,content:base64?{encoding:'base64',text:Buffer.from(text).toString('base64')}:{text}}};
}
const summary=(value=snapshot)=>entry('characters/current/summary',value);
const sample=(days,time=1)=>entry('users/me/stats',stats(days),time);
const har=(...entries)=>({log:{entries}});
test('latest matching league streak is the sole output, including zero and values over the skill cap',()=>{
  const raw=har(entry('users/me/stats',stats(14),7,true),summary(),sample(3,2));
  const before=JSON.stringify(raw);
  assert.deepEqual(context(raw,input),{streak:14});
  assert.equal(JSON.stringify(raw),before);
  assert.deepEqual(context(har(sample(0),summary()),input),{streak:0});
  assert.deepEqual(context(har(summary(),sample(6)),input),{streak:6});
});
test('ignore unrelated, absent and malformed streak data instead of carrying a prior value forward',()=>{
  const wrongOrigin=sample(2);wrongOrigin.request.url=wrongOrigin.request.url.replace('.tv/','.tv.example/');
  const wrongMethod=sample(2);wrongMethod.request.method='POST';
  const failed=sample(3);failed.response.status=403;
  const invalid=sample(2);invalid.response.content.text='{';
  const wrongPath=entry('users/me/log',stats(7));
  for(const row of [wrongOrigin,wrongMethod,wrongPath,failed,invalid,sample(null),sample(-1),sample(1.5),sample('4'),sample(undefined)]){
    assert.deepEqual(context(har(summary(),row),input),{streak:null});
  }
  assert.deepEqual(context(har(sample(7)),input),{streak:null});
  assert.deepEqual(context({...input,streak:3},input),{streak:null});
  assert.deepEqual(context(null,null),{streak:null});
});
test('bind the result to the imported summary, character, account and league',()=>{
  const otherLeague=entry('users/me/stats',stats(5,{leagueId:'other'}));
  const otherUser=entry('users/me/stats',{...stats(5),userId:'other'});
  const otherProfile=entry('users/me/stats',stats(5,{twitchUserId:'other'}));
  for(const extra of [otherUser,otherProfile,otherLeague,summary({...snapshot,id:'another'}),summary({...snapshot,leagueId:undefined})]){
    assert.deepEqual(context(har(summary(),sample(3),extra),input),{streak:null});
  }
  assert.deepEqual(context(har(summary(),sample(3)),{summary:{...input.summary,level:11}}),{streak:null});
});
