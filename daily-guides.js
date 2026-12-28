// A shared accordion for the help guides; adding another matching button and
// panel automatically joins the same one-open-at-a-time group.
(function(){
 const root=document.querySelector('.daily-guides');
 if(!root)return;
 root.addEventListener('click',event=>{
  const selected=event.target.closest('[data-daily-guide]');
  if(!selected||!root.contains(selected))return;
  const open=selected.getAttribute('aria-expanded')!=='true';
  for(const button of root.querySelectorAll('[data-daily-guide]')){
   const panel=document.getElementById(button.getAttribute('aria-controls'));
   const expanded=button===selected&&open;
   button.setAttribute('aria-expanded',String(expanded));
   if(panel)panel.hidden=!expanded;
  }
 });
})();
