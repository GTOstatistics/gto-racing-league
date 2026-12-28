(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GTO_DAILY_LIFECYCLE=api;})(typeof window==='undefined'?globalThis:window,function(){
 // Safari/WKWebView may signal dismissal through pagehide, visibilitychange or
 // window blur. Consume a single reopen per away transition; never confuse an
 // ordinary native dropdown or text-field interaction with leaving the site.
 function createResumeTracker(now=()=>Date.now()){
  let away=false,lastResume=-Infinity;
  return {markAway(){away=true;},markBlur(interactive){if(!interactive)away=true;},resume(persisted=false){const time=now();if(!away&&(!persisted||time-lastResume<800))return false;away=false;lastResume=time;return true;},clear(){away=false;},isAway(){return away;}};
 }
 return {createResumeTracker};
});
