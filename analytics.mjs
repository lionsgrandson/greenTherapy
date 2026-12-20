
import "./site-config.js";
const KEY="gt-optional-analytics";
const ORIGIN="https://greentherapy.co.il";
const PATHS=new Set(["/","/about.html","/blog","/blog.html","/contact.html","/couple.html","/healthy-bar.html","/ice-bath.html","/retreat","/retreat.html","/spa.html","/treatments","/treatments.html","/workshops.html"]);
const CANON={"/index.html":"/","/blog/":"/blog","/blog.html":"/blog","/retreat.html":"/retreat","/treatments.html":"/treatments"};
const EMAIL_OR_FORM_PAGES=new Set(["/contact.html"]);
export function safePage(location){
 if(location.origin!==ORIGIN)return null;
 const path=CANON[location.pathname]??location.pathname;
 return PATHS.has(path)&&!EMAIL_OR_FORM_PAGES.has(path)?ORIGIN+path:null;
}
const SEARCH_ENGINES=new Set(["google.com","www.google.com","google.co.il","www.google.co.il","bing.com","www.bing.com","duckduckgo.com","www.duckduckgo.com","search.yahoo.com"]);
export function safeReferrer(source){
 try{
  const u=new URL(source);
  if(["https:","http:"].includes(u.protocol)&&!u.username&&!u.password&&!u.port&&SEARCH_ENGINES.has(u.hostname))return "https://"+u.hostname+"/";
 }catch{}
 return ORIGIN+"/";
}
export function startAnalytics({win=window,doc=document,lang="he",id=win.GREEN_THERAPY_CONFIG?.googleAnalyticsId}={}){
 if(win.location.origin!==ORIGIN||!/^G-[A-Z0-9]{10,14}$/.test(id??"")||win.__gtAnalytics)return;
 win.__gtAnalytics=true;
 const page=safePage(win.location), referrer=safeReferrer(doc.referrer);
 const read=()=>{try{return win.localStorage.getItem(KEY);}catch{return null;}};
 const persist=value=>{try{win.localStorage.setItem(KEY,value);}catch{}};
 let selected=read(), script, sent=false;
 const disable="ga-disable-"+id;
 function activate(){
  if(!page||sent||selected!=="allow")return;
  sent=true;win[disable]=false;win.dataLayer=win.dataLayer||[];
  const tag=function(){win.dataLayer.push(arguments);};
  tag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
  tag("js",new Date());
  tag("config",id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:page,page_referrer:referrer,page_title:"Green Therapy"});
  tag("event","page_view",{send_to:id,page_location:page,page_referrer:referrer,page_title:"Green Therapy"});
  script=doc.createElement("script");
  script.async=true;script.referrerPolicy="no-referrer";
  script.src="https://www.googletagmanager.com/gtag/js?id="+id;
  doc.head.append(script);
 }
 function deactivate(){
  win[disable]=true;script?.remove();
  const cookieNames=doc.cookie.split(";").map(c=>c.trim().split("=")[0]).filter(name=>/^_ga(?:_[A-Z0-9]+)?$/.test(name));
  for(const name of cookieNames){
   doc.cookie=name+"=; Max-Age=0; Path=/; Secure; SameSite=Lax";
   doc.cookie=name+"=; Max-Age=0; Path=/; Domain=greentherapy.co.il; Secure; SameSite=Lax";
  }
 }
 const en=lang==="en";
 const ui=doc.createElement("div");ui.className="gt-analytics-settings";
 ui.dir=en?"ltr":"rtl";
 const prompt=doc.createElement("section");prompt.className="gt-analytics-prompt";prompt.setAttribute("aria-label",en?"Optional analytics":"ניתוח שימוש אופציונלי");
 const explanation=doc.createElement("p");
 explanation.textContent=en?"Allow Google Analytics to measure visits on this site? It is optional.":"לאפשר ל-Google Analytics למדוד ביקורים באתר? הבחירה אינה חובה.";
 function button(text,parent,click){
  const b=doc.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",click);parent.append(b);return b;
 }
 const set=value=>{selected=value;persist(value);prompt.hidden=true;if(value==="allow"){if(sent){win[disable]=false;if(script&&!script.isConnected)doc.head.append(script);}else activate();}else deactivate();options.focus?.();};
 const options=button(en?"Analytics settings":"העדפות מדידת שימוש",ui,()=>{prompt.hidden=!prompt.hidden;if(!prompt.hidden)allow.focus?.();});
 options.setAttribute("aria-controls","gt-analytics-prompt");
 prompt.id="gt-analytics-prompt";prompt.append(explanation);
 const allow=button(en?"Allow analytics":"לאשר מדידה",prompt,()=>set("allow"));
 button(en?"Decline analytics":"ללא מדידה",prompt,()=>set("decline"));
 const privacy=doc.createElement("a");privacy.href="/privacy.html";privacy.textContent=en?"Privacy policy":"מדיניות פרטיות";prompt.append(privacy);
 ui.append(prompt);prompt.hidden=selected==="allow"||selected==="decline";
 const footer=doc.getElementById("gt-footer-root");
 if(footer?.before)footer.before(ui);else doc.body.append(ui);
 win.addEventListener("storage",e=>{if(e.key===KEY||e.key===null){selected=read();prompt.hidden=selected==="allow"||selected==="decline";if(selected!=="allow")deactivate();else if(!sent)activate();}});
 if(selected==="allow")activate();
}
