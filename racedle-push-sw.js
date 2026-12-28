// Dedicated notification handler; no archive caching or fetch interception.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
 let p={};try{p=e.data?.json()||{};}catch{}
 e.waitUntil(self.registration.showNotification(p.title||'Gtodle',{body:p.body||'Your daily challenge is ready.',tag:p.tag||'gto-racedle',icon:new URL('icon-192.png',self.registration.scope).href,badge:new URL('icon-192.png',self.registration.scope).href,data:{url:new URL('#daily-games',self.registration.scope).href}}));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const url=new URL('#daily-games',self.registration.scope).href;
 e.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const same=windows.find(c=>c.url.startsWith(self.registration.scope));if(same){await same.navigate(url);await same.focus();}else await self.clients.openWindow(url);})());
});
