(() => {
  const q = new URLSearchParams(location.search);
  let saved; try { saved = localStorage.getItem("gt-lang"); } catch {}
  const en = (q.get("lang") || saved) === "en";
  const t = (he, english) => en ? english : he;
  const title = document.getElementById("blog-title"), intro = document.getElementById("blog-intro"), status = document.getElementById("blog-status"), grid = document.getElementById("blog-posts"), back = document.getElementById("blog-back");
  const el = (tag, cls, value) => { const n = document.createElement(tag); if(cls) n.className=cls; if(value!=null) n.textContent=value; return n; };
  const href = slug => { const params = new URLSearchParams(); if(slug) params.set("post",slug); if(en) params.set("lang","en"); return "blog.html"+(params.size?"?"+params:""); };
  const localized = p => en && p.en ? {...p,...p.en} : p;
  const meta = p => [p.category, p.date && new Intl.DateTimeFormat(en?"en-GB":"he-IL",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(p.date+"T00:00:00Z"))].filter(Boolean).join(" · ");
  function photo(p) {
    if(!p.image) return null;
    let url; try { url=new URL(p.image,location.href); } catch { return null; }
    if(url.origin!==location.origin || !/^https?:$/.test(url.protocol)) return null;
    const img=el("img"); img.src=url.href; img.alt=p.imageAlt||""; img.loading="lazy"; img.decoding="async"; img.addEventListener("error",()=>img.remove()); return img;
  }
  document.getElementById("blog-skip").textContent=t("דלגו לתוכן","Skip to content");
  title.textContent=t("הבלוג שלנו","Our blog");
  intro.textContent=t("רעיונות, סיפורים והשראה מעולם הוולנס, הספא ואירועי החברה.","Ideas, stories and inspiration from the world of wellness, spa and corporate events.");
  if(en){document.title="Blog | Green Therapy";document.querySelector('meta[name="description"]').content=intro.textContent;}
  status.textContent=t("טוען מאמרים…","Loading articles…"); back.textContent=t("כל המאמרים","All articles"); back.href=href();
  async function load() {
    try {
      const res=await fetch("blogs.json",{cache:"no-cache"}); if(!res.ok) throw Error("HTTP "+res.status);
      const data=await res.json(); if(!Array.isArray(data)) throw Error("Expected an array");
      const seen=new Set();
      const posts=data.filter(p=>p && p.published!==false && typeof p.slug==="string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) && typeof p.title==="string" && typeof p.excerpt==="string" && Array.isArray(p.content) && (!p.date || (/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Number.isFinite(Date.parse(p.date))))).filter(p=>{if(seen.has(p.slug))return false;seen.add(p.slug);return true;}).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
      const slug=q.get("post");
      if(slug) {
        back.hidden=false; const raw=posts.find(p=>p.slug===slug);
        if(!raw){status.textContent=t("המאמר לא נמצא.","Article not found.");return;}
        const p=localized(raw); title.textContent=p.title; intro.textContent=p.excerpt; document.title=p.title+" | Green Therapy";
        document.querySelector('meta[name="description"]').content=p.excerpt;
        const article=el("article","gt-blog-article"); if(en&&!raw.en){article.lang="he";article.dir="rtl";title.lang="he";title.dir="rtl";intro.lang="he";intro.dir="rtl";}
        const image=photo(p); if(image) article.append(image);
        article.append(el("p","gt-blog-meta",meta(raw.en&&en?{...raw,category:p.category}:raw))); for(const paragraph of p.content) if(typeof paragraph==="string") article.append(el("p","",paragraph));
        grid.style.display="block"; grid.append(article);
      } else {
        if(!posts.length){status.textContent=t("מאמרים חדשים יפורסמו בקרוב.","New articles are coming soon.");return;}
        for(const raw of posts){const p=localized(raw), card=el("article","gt-blog-card"), body=el("div","gt-blog-card-body"); const image=photo(p); if(image)card.append(image); if(en&&!raw.en){body.lang="he";body.dir="rtl";} body.append(el("span","gt-blog-meta",meta({...raw,category:p.category})),el("h2","",p.title),el("p","",p.excerpt)); const link=el("a","gt-blog-link",t("לקריאת המאמר","Read article")); link.href=href(raw.slug); link.setAttribute("aria-label",link.textContent+": "+p.title); body.append(link); card.append(body); grid.append(card);}
      }
      status.hidden=true;
    } catch(error){grid.replaceChildren();status.textContent=t("לא ניתן לטעון את המאמרים כרגע. נסו שוב מאוחר יותר.","Articles could not be loaded. Please try again later."); console.warn("Blog loading failed",error);}
  }
  load();
})();
