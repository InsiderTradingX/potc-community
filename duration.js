// POTC stores flat base duration in milliseconds and duration percentages in basis points.
// Convert only for display so routing, saved plans and imported game data retain their units.
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.POTCDuration = api;
})(globalThis, function() {
  'use strict';
  const number = new Intl.NumberFormat('en-US', {maximumFractionDigits: 6});
  const tokens = {ai:'AI', tts:'TTS', sfx:'SFX', voicefx:'VoiceFX', camfx:'CamFX'};
  const title = s => s.split('_').map(w=>Object.hasOwn(tokens,w)?tokens[w]:w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
  function parts(m) {
    if (!m || typeof m !== 'object') return null;
    const key=m.key||m.stat, kind=m.kind, raw=m.value??m.bps??m.v;
    if (!['baseDurationFlat','durationBps'].includes(key) || !['AddFlat','AddPct','MorePct'].includes(kind) || !Number.isFinite(raw)) return null;
    const tags=Array.isArray(m.tags)?m.tags.filter(t=>typeof t==='string'):[];
    const scopes=tags.filter(t=>/^redemption_type:[a-z0-9_]+$/.test(t));
    const scope=scopes.length===1?scopes[0]:null;
    const name=(scope?title(scope.slice('redemption_type:'.length))+' ':'')+(key==='baseDurationFlat'?'Base Duration':'Duration');
    const time=key==='baseDurationFlat' && kind==='AddFlat';
    return {name, value:raw/(time?1000:100), unit:time?'seconds':'%', tags:tags.filter(t=>t!==scope)};
  }
  function formatLine(m) {
    const d=parts(m);
    if (!d) return null;
    const {name,value,unit,tags}=d, magnitude=number.format(Math.abs(value));
    const line=unit==='seconds'
      ? (value>0?'+':value<0?'-':'')+magnitude+(Math.abs(value)===1?' second to ':' seconds to ')+name
      : magnitude+'% '+(m.kind==='MorePct'?(value<0?'less':'more'):(value<0?'reduced':'increased'))+' '+name;
    return line+(tags.length?' · '+tags.join(', '):'');
  }
  return Object.freeze({parts, formatLine});
});
