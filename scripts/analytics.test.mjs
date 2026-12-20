
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
globalThis.window={};
const {safePage,safeReferrer,startAnalytics}=await import("../analytics.mjs");
const production="https://greentherapy.co.il";
function env(url,stored={}){
 const docElement=tag=>({tag,children:[],events:{},attributes:{},hidden:false,isConnected:false,
  addEventListener(name,fn){this.events[name]=fn;},
  setAttribute(k,v){this.attributes[k]=v;},
  append(...items){for(const item of items){item.isConnected=true;this.children.push(item);}},
  remove(){this.isConnected=false;this.removed=true;},
  focus(){},
 });
 const settings=docElement("div"),head=docElement("head"),body=docElement("body");
 const win={location:new URL(url),events:{},localStorage:{getItem:key=>stored[key]??null,setItem(key,value){stored[key]=value;}},addEventListener(key,callback){this.events[key]=callback;}};
 const expired=[];
 const doc={head,body,createElement:docElement,getElementById:()=>null,get cookie(){return "_ga=existing; _ga_M4212SDZ8W=value; session=unchanged";},set cookie(value){expired.push(value);}};
 return {win,doc,head,body,expired,buttons:()=>{const ui=body.children[0];return [ui.children[0],...ui.children[1].children.filter(e=>e.tag==="button")];},stored};
}
const init=(e)=>startAnalytics({...e,lang:"en",id:window.GREEN_THERAPY_CONFIG.googleAnalyticsId});
test("canonical page filtering removes query/hash and excludes sensitive paths and preview hosts",()=>{
 assert.equal(safePage(new URL(production+"/retreat.html?email=person@example.test#name")),production+"/retreat");
 assert.equal(safePage(new URL(production+"/contact.html?phone=private")),null);
 assert.equal(safePage(new URL(production+"/unknown/account")),null);
 assert.equal(safePage(new URL("https://preview.workers.dev/")),null);
});
test("default and reject send nothing; allow emits one safe pageview across repeated initialization",()=>{
 const e=env(production+"/?phone=private#message");e.doc.referrer="https://www.google.co.il/search?q=private#hidden";init(e);
 assert.equal(e.head.children.length,0);
 const [settings,allow,decline]=e.buttons();
 decline.events.click();
 assert.equal(e.head.children.length,0);assert.equal(e.win.dataLayer,undefined);
 assert.equal(e.stored["gt-optional-analytics"],"decline");
 settings.events.click();allow.events.click();init(e);allow.events.click();
 assert.equal(e.head.children.length,1);
 const [script]=e.head.children;
 assert.match(script.src,/gtag\/js\?id=G-M4212SDZ8W$/);
 assert.equal(script.referrerPolicy,"no-referrer");
 const events=e.win.dataLayer.map(args=>Array.from(args));
 assert.equal(events.filter(x=>x[0]==="event"&&x[1]==="page_view").length,1);
 assert.equal(events.find(x=>x[0]==="config")[2].send_page_view,false);
 assert.equal(events.find(x=>x[0]==="consent")[2].ad_storage,"denied");
 assert.equal(events.find(x=>x[0]==="event")[2].page_location,production+"/");
 assert.equal(events.find(x=>x[0]==="event")[2].page_referrer,"https://www.google.co.il/");
 assert.doesNotMatch(JSON.stringify(events),/phone=private|#message|contact_click|q=private|#hidden/);
 assert.equal(safeReferrer("https://www.google.co.il.evil.test/?secret=yes"),production+"/");
 assert.equal(safeReferrer("https://unrelated.test/?secret=yes"),production+"/");
});
test("revoke disables Google, removes the script, expires only GA cookies, and persists across pages",()=>{
 const stored={"gt-optional-analytics":"allow"};const e=env(production+"/about.html",stored);init(e);
 const [settings,,decline]=e.buttons();settings.events.click();decline.events.click();
 assert.equal(e.win["ga-disable-G-M4212SDZ8W"],true);
 assert.equal(e.head.children[0].removed,true);
 assert.ok(e.expired.length>0);
 assert.ok(e.expired.every(x=>/^_ga(?:_[A-Z0-9]+)?=/.test(x)));
 const next=env(production+"/",stored);init(next);assert.equal(next.head.children.length,0);
});
test("preview and contact pages remain silent even with stored permission",()=>{
 for(const url of ["https://preview.workers.dev/","http://greentherapy.co.il/","https://www.greentherapy.co.il/",production+"/contact.html"]){
  const e=env(url,{"gt-optional-analytics":"allow"});init(e);assert.equal(e.head.children.length,0,url);
 }
});
test("homepage and service routes use the shared integration, not inline analytics",()=>{
 for(const page of ["index.html","privacy.html","treatments.html","retreat.html","workshops.html"]){
  const html=readFileSync(new URL("../"+page,import.meta.url),"utf8");
  assert.match(html,/src="shared-components.js" type="module"/);
  assert.doesNotMatch(html,/googletagmanager.com\/gtag|G-M4212SDZ8W/);
 }
 const shared=readFileSync(new URL("../shared-components.js",import.meta.url),"utf8");
 assert.match(shared,/startAnalytics\(\{lang:LANG\}\)/);
 assert.doesNotMatch(shared,/contact_click|window\.gtag/);
});
