(()=>{
 const root=document.getElementById('daily-push');if(!root)return;
 let active=false,registration=null,config=null,enabled=false,busy=false,epoch=0;
 const supported=()=>window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 async function call(path,body){const {response,data}=await window.GTO_DAILY_API.request('push/'+path,body);if(!response.ok)throw Error(data.error||'Notification setup failed.');return data;}
 function message(text){const m=root.querySelector('.daily-push-message');if(m)m.textContent=text;}
 function paint(){root.hidden=!active;if(!active)return;const blocked=!supported()||(isIOS()&&!standalone())||Notification.permission==='denied';
 root.innerHTML='<div><strong>Allow push notifications?</strong><small>Optional daily Gtodle reminder at 8 PM Eastern if you haven’t finished.</small></div><div class="daily-push-buttons"><button type="button" data-push="yes" aria-pressed="'+enabled+'" '+((busy||!config?.available||!registration||blocked)?'disabled':'')+'>Yes</button><button type="button" data-push="no" aria-pressed="'+(!enabled)+'" '+(busy?'disabled':'')+'>No</button>'+(config?.testAvailable&&enabled?'<button type="button" data-push="test" '+(busy?'disabled':'')+'>Send test notification</button>':'')+'</div><p class="daily-push-message" role="status"></p>';
 if(isIOS()&&!standalone())message('On iPhone, add GTO to your Home Screen and open it there to enable notifications.');else if(!supported())message('Push notifications are not supported by this browser.');else if(Notification.permission==='denied')message('Notifications are blocked in your device settings.');else if(config&&!config.available)message('Push notifications are not configured yet.');
 }
 async function init(){const token=++epoch;enabled=false;paint();try{config=await call('config');if(token!==epoch||!active)return;if(!supported()||(isIOS()&&!standalone())||!config.available){paint();return;}
 registration=await navigator.serviceWorker.register('racedle-push-sw.js',{scope:'./'});await navigator.serviceWorker.ready;const sub=await registration.pushManager.getSubscription();if(token!==epoch||!active)return;
 if(sub&&Notification.permission==='granted')enabled=(await call('status',{endpoint:sub.endpoint})).enabled;paint();
 }catch(e){if(token===epoch&&active){paint();message('Push notification setup is unavailable on this device.');}}}
 const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
 async function disable(){if(!registration)return;const sub=await registration.pushManager.getSubscription();if(sub){await call('unsubscribe',{endpoint:sub.endpoint});await sub.unsubscribe();}enabled=false;}
 root.addEventListener('click',async e=>{const b=e.target.closest('[data-push]');if(!b||busy)return;const choice=b.dataset.push;
 if(choice==='yes'&&(!registration||!config?.available))return;
 busy=true;let notice='';
 try{
  if(choice==='yes'){
   // Permission is requested only from this direct user interaction.
   const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();if(permission!=='granted'){notice='Notifications remain off.';return;}
   let sub=await registration.pushManager.getSubscription();if(!sub)sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(config.publicKey)});
   enabled=(await call('subscribe',{subscription:sub.toJSON()})).enabled;notice='Notifications enabled on this device.';
  }else if(choice==='no'){await disable();notice='Notifications are off on this device.';}
  else if(choice==='test'){const sub=await registration.pushManager.getSubscription();if(!sub)throw Error('Enable notifications first.');await call('test',{endpoint:sub.endpoint});notice='Test sent. Check your phone’s notifications.';}
 }catch(err){notice=err.message||'Unable to configure notifications.';}finally{busy=false;paint();message(notice);}
 });
 window.GTO_PUSH={setActive(on){if(active===on)return;active=on;if(on)init();else{epoch++;paint();}},async logout(){try{await disable();}catch{}enabled=false;}};
})();
