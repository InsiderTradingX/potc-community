// Read the league watch streak only when the stats and character responses agree.
// Account keys are transient equality checks. Nothing from stats enters a character export.
'use strict';
((root)=>{
  const SUMMARY='/api/v1/characters/current/summary', STATS='/api/v1/users/me/stats';
  const validId=s=>typeof s==='string' && s.length>0 && s.length<=128 && s.trim()===s;
  function body(content){
    if(typeof content?.text!=='string'||content.text.length>1000000)return null;
    if(content.encoding&&content.encoding!=='base64')return null;
    try {
      const text=content.encoding==='base64'
        ?new TextDecoder().decode(Uint8Array.from(atob(content.text),v=>v.charCodeAt(0)))
        :content.text;
      const value=JSON.parse(text);
      return value && !value.error && value.success!==false ? value : null;
    } catch {return null;}
  }
  function context(raw,input){
    const unknown={streak:null};
    const summary=input?.summary;
    if(!Array.isArray(raw?.log?.entries)||!Number.isSafeInteger(summary?.level))return unknown;
    let character=null, latest=-Infinity, snapshotTime=-Infinity, stats=null;
    for(const e of raw.log.entries){
      if(e?.response?.status!==200||e?.request?.method!=='GET')continue;
      let url;
      try {url=new URL(e.request.url);}catch{continue;}
      if(url.origin!=='https://potc.quin69.tv'||url.username||url.password||
        (url.pathname!==SUMMARY&&url.pathname!==STATS))continue;
      const t=Date.parse(e.startedDateTime);
      if(!Number.isFinite(t))return unknown;
      const data=body(e.response.content);
      if(url.pathname===SUMMARY){
        if(!data||!Number.isFinite(data.level))continue;
        if(![data.id,data.twitchUserId,data.leagueId].every(validId))return unknown;
        if(character&&(data.id!==character.id||data.twitchUserId!==character.twitchUserId||
          data.leagueId!==character.leagueId))return unknown;
        if(t>=snapshotTime){character=data;snapshotTime=t;}
      }else if(t>=latest){
        latest=t;stats=data;
      }
    }
    const league=stats?.league;
    if(!character||!league||character.level!==summary.level||
      character.xp?.total!==summary.xp?.total||character.subscriptionTier!==summary.subscriptionTier||
      stats.userId!==character.twitchUserId||league.twitchUserId!==character.twitchUserId||
      league.leagueId!==character.leagueId)return unknown;
    const days=league.watchStreak;
    return Number.isSafeInteger(days)&&days>=0?{streak:days}:unknown;
  }
  const api={context};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.POTCXPCapture=api;
})(globalThis);
