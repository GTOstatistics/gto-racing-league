// Gtodle's first-party, persistent session is transferred by an opaque bearer
// token to the production game service. No third-party cookies are required.
(()=>{
 const service='https://gtodle-game-service.gavynwalkermorrison.chatgpt.site';
 const key='gtodle_session_v1';let token='';
 try{token=localStorage.getItem(key)||'';}catch{}
 function save(value){token=value||'';try{if(token)localStorage.setItem(key,token);else localStorage.removeItem(key);}catch{}}
 async function request(path,body){
  const headers={...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})};
  const response=await fetch(service+'/api/racedle/'+path,{mode:'cors',credentials:'omit',cache:'no-store',headers,...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});
  let data;try{data=await response.json();}catch{throw Error('Daily Games is temporarily unavailable.');}
  if(response.ok&&/^[0-9a-f]{64}$/.test(data.sessionToken||''))save(data.sessionToken);
  if((path==='logout'&&response.ok)||(path==='state'&&response.ok&&!data.profile)||response.status===401)save('');
  return {response,data};
 }
 window.GTO_DAILY_API={request};
})();
