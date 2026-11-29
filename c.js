/* Private visit counter for brightwinslab.com: no cookies, no IP, no names. Counts are only visible to Bright Wins Lab. Add ?nocount to any page once to stop counting your own visits on that browser. */
(function(){try{
var U='https://zlwwciyybxvxxdzhvabj.supabase.co/rest/v1/site_events',K='sb_publishable_KIWNsSULNkQQDgSzqTUW3Q_Ka-jA927';
if(navigator.webdriver)return;
var q=new URLSearchParams(location.search);
try{if(q.has('nocount'))localStorage.setItem('bwl-nocount','1');if(localStorage.getItem('bwl-nocount'))return;}catch(e){}
var ua=navigator.userAgent,dev=/Android/i.test(ua)?'android':(/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))?'iphone':/Mobi/i.test(ua)?'other':'desktop';
var src=q.get('utm_source');
if(!src){try{var h=document.referrer?new URL(document.referrer).hostname.replace(/^www\./,''):'';src=h&&h!==location.hostname?h:'direct'}catch(e){src='direct'}}
var camp=q.get('utm_campaign'),page=location.pathname.slice(0,80);
function send(ev){try{fetch(U,{method:'POST',keepalive:true,headers:{apikey:K,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({page:page,event:ev,source:String(src).slice(0,60),campaign:camp?camp.slice(0,60):null,device:dev})}).catch(function(){})}catch(e){}}
send('view');
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a');if(!a)return;var h=a.href||'';
var ev=/play\.google\.com/.test(h)?'play_click':/win-the-day-legal\/app/.test(h)?'web_click':/printable-chore-chart/.test(h)?'printable_click':/eye-gaze-beta/.test(h)?'beta_click':null;if(ev)send(ev)},true);
}catch(e){}})();
