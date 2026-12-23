/* IMDX 2027 public site ↔ platform integration (PRD v1.4 FR-003/005/009/010/024/030).
   Works only on the same-domain UAT/production deployment; on static previews it degrades to
   the existing static content. No payment or admission logic runs in the browser. */
(()=>{"use strict";
 const onPreview=location.hostname.endsWith("github.io")||location.protocol==="file:";
 const api=(window.IMDX_UAT_BASE_URL&&/^https:\/\//.test(window.IMDX_UAT_BASE_URL)?window.IMDX_UAT_BASE_URL.replace(/\/$/,""):"")+"/api/public";
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 // FR-001/NFR-09 + CR-LANG-01: English and Simplified Chinese. /zh/... is the Chinese URL of every page (nginx serves the same
 // static file); ?lang=zh|en and a remembered preference are also honoured. CMS serves zh layouts with English fallback.
 const zhPath=/^\/zh(\/|$)/.test(location.pathname);
 const langParam=new URLSearchParams(location.search).get("lang");
 try{if(langParam==="zh"||langParam==="en")localStorage.setItem("imdx-lang",langParam)}catch{}
 let stored=null;try{stored=localStorage.getItem("imdx-lang")}catch{}
 const lang=zhPath||langParam==="zh"||(!langParam&&stored==="zh")?"zh":"en";
 const L=(en,zh)=>lang==="zh"?zh:en;
 document.documentElement.lang=lang==="zh"?"zh-Hans":"en";
 const enPath=p=>p.replace(/^\/zh(?=\/|$)/,"")||"/";
 if(lang==="zh"){const c=document.querySelector('link[rel="canonical"]');if(c&&zhPath)c.href=c.href.replace(/^(https?:\/\/[^/]+)(?!\/zh\/)/,"$1/zh");
  // Keep visitors in Chinese when following absolute site links (app routes /account, /admin, /api stay as they are).
  if(zhPath)document.querySelectorAll('a[href^="/"]').forEach(a=>{const h=a.getAttribute("href");if(!/^\/(zh|api|account|admin|floorplan|conferences|assets)(\/|$)/.test(h))a.setAttribute("href","/zh"+h)})}
 (()=>{const nav=document.getElementById("navLinks");if(!nav||document.querySelector(".lang-switch"))return;const w=document.createElement("div");w.className="lang-switch";w.setAttribute("role","group");w.setAttribute("aria-label",L("Language","语言"));
  [["en","EN","English"],["zh","中文","简体中文"]].forEach(([code,label,title])=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-pressed",String(code===lang));b.lang=code==="zh"?"zh-Hans":"en";b.title=title;
   b.addEventListener("click",()=>{try{localStorage.setItem("imdx-lang",code)}catch{}const u=new URL(location.href);u.searchParams.delete("lang");const base=enPath(u.pathname);u.pathname=code==="zh"?"/zh"+(base==="/"?"/":base):base;location.assign(u.toString())});w.append(b)});
  // Mobile: keep EN / 中文 in the always-visible header next to the hamburger (not inside the drawer); desktop keeps it at the end of the links.
  const mq=window.matchMedia("(max-width: 850px)"),toggle=document.getElementById("navToggle");
  const place=()=>{if(mq.matches&&toggle)toggle.before(w);else nav.append(w)};place();mq.addEventListener?.("change",place)})();

 // CR-LANG-01: compact page hero of the inner pages (outside the CMS sections) carries its Chinese text in data-zh.
 if(lang==="zh"){document.querySelectorAll("[data-zh]").forEach(el=>{el.textContent=el.dataset.zh});
  const t=document.querySelector(".page-hero h1");if(t&&document.title.includes(" — "))document.title=t.textContent.trim()+" — "+document.title.split(" — ").slice(1).join(" — ")}

 // FR-001: breadcrumb on inner pages (Home › Page).
 const main=document.querySelector("main");
 if(main&&location.pathname.replace(/\/$/,"")&&!document.querySelector("nav.breadcrumb")){const h=document.querySelector("main h1");if(h){const nav=document.createElement("nav");nav.className="breadcrumb container";nav.setAttribute("aria-label","Breadcrumb");
  nav.innerHTML=`<ol><li><a href="${lang==="zh"?"/zh/":"/"}">${lang==="zh"?"首页":"Home"}</a></li><li aria-current="page">${esc(h.textContent.trim().slice(0,80))}</li></ol>`;main.prepend(nav)}}

 // FR-030: keep UTM attribution for the session (non-sensitive).
 try{const q=new URLSearchParams(location.search);const utm={};["utm_source","utm_medium","utm_campaign"].forEach(k=>{const v=q.get(k);if(v)utm[k]=v.slice(0,100)});if(Object.keys(utm).length)sessionStorage.setItem("imdx-utm",JSON.stringify(utm))}catch{}
 const utm=()=>{try{return JSON.parse(sessionStorage.getItem("imdx-utm")||"{}")}catch{return {}}};

 // FR-003: countdown to 26 May 2027 09:00 WIB; honest states once started/ended.
 const START=Date.parse("2027-05-26T09:00:00+07:00"),END=Date.parse("2027-05-28T18:00:00+07:00");
 document.querySelectorAll("[data-countdown]").forEach(el=>{
  el.setAttribute("aria-live","off");
  const tick=()=>{const now=Date.now();
   if(now>=END){el.textContent=lang==="zh"?"展会已结束":"The event has ended";return false}
   if(now>=START){el.textContent=lang==="zh"?"展会正在进行中":"The event is ongoing";return false}
   const s=Math.floor((START-now)/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);
   el.textContent=(lang==="zh"?`距开幕还有 ${d} 天 ${h} 小时 ${m} 分钟`:`${d} days ${h} hrs ${m} min to go`);return true};
  if(tick()){const t=setInterval(()=>{if(!tick())clearInterval(t)},30000)}
 });

 // FR-005/009/035: published CMS items replace static fallbacks; drafts never reach the browser.
 // FR-017: partnership CTA preselects the enquiry topic on the contact page.
 const topic=new URLSearchParams(location.search).get("topic");
 // Downloads: a file card with a PDF / document icon so it is obvious the file can be downloaded.
 const fileExt=i=>{const t=String(i.fileType||"").toUpperCase().replace(/^.*\//,"");const fromUrl=(String(i.url||"").split("?")[0].match(/\.([a-z0-9]{2,5})$/i)||[])[1];return (t==="APPLICATION/PDF"?"PDF":t)||(fromUrl||"FILE").toUpperCase()};
 const fileIcon=ext=>`<svg class="dl-icon" viewBox="0 0 40 48" aria-hidden="true" focusable="false"><path d="M6 1h20l13 13v29a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4z" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M26 1v9a4 4 0 0 0 4 4h9" fill="none" stroke="currentColor" stroke-width="2"/><rect x="0" y="25" width="30" height="14" rx="3" fill="currentColor"/><text x="15" y="35.5" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" font-family="Arial,sans-serif">${esc(ext.slice(0,4))}</text></svg>`;
 // Owner prompt 04: CMS-uploaded files are saved under the document title (server sends Content-Disposition with it).
 const dlHref=u=>/^\/api\/public\/media\/[0-9a-f-]{36}\.pdf$/.test(String(u))?u+"?download=1"+(lang==="zh"?"&lang=zh":""):u;
 const downloadItem=i=>{const ext=fileExt(i),size=i.fileSizeBytes?(i.fileSizeBytes>=1048576?(i.fileSizeBytes/1048576).toFixed(1)+" MB":Math.max(1,Math.round(i.fileSizeBytes/1024))+" KB"):"";
  const meta=[ext,size,L("Updated","更新于")+" "+new Date(i.updatedAt).toLocaleDateString(lang==="zh"?"zh-CN":"en-GB",{timeZone:"Asia/Jakarta"})].filter(Boolean).join(" · ");
  return `<li class="cms-download${ext==="PDF"?" is-pdf":""}"><a href="${esc(dlHref(i.url))}" download aria-label="${esc(L("Download","下载")+" "+i.title+" ("+[ext,size].filter(Boolean).join(", ")+")")}">${fileIcon(ext)}<span class="dl-text"><strong>${esc(i.title)}</strong><small>${esc(meta)}</small></span><span class="dl-action" aria-hidden="true">${L("Download","下载")} <b>↓</b></span></a></li>`};
 const renderList=async box=>{
  if(onPreview)return;
  try{const r=await fetch(`${api}/content?kind=${encodeURIComponent(box.dataset.cmsKind)}&locale=${lang}`);if(!r.ok)return;const {items}=await r.json();if(!items?.length)return;
   const kind=box.dataset.cmsKind;
   box.innerHTML=items.map(i=>kind==="DOWNLOAD"
    ?downloadItem(i)
    :kind==="GALLERY"?`<li class="cms-gallery"><a href="${esc(i.imageUrl)}" target="_blank" rel="noopener"><img src="${esc(i.imageUrl)}" alt="${esc(i.altText||i.title)}" loading="lazy"></a><span>${esc(i.title)}${i.role?" · "+esc(i.role):""}</span></li>`
    :`<li class="cms-partner">${i.imageUrl?`<img src="${esc(i.imageUrl)}" alt="${esc(i.altText||i.title)}" loading="lazy">`:""}<strong>${esc(i.title)}</strong>${i.role?`<span>${esc(i.role)}</span>`:""}${i.summary?`<p>${esc(i.summary)}</p>`:""}</li>`).join("");
   box.hidden=false;box.closest("[data-cms-section]")?.removeAttribute("hidden");
  }catch{}
 };
 document.querySelectorAll("[data-cms-kind]").forEach(renderList);
 // Exhibitors › Exhibitor Downloads: one card per file published in CMS › Website content › Downloads (nothing else);
 // the section stays hidden while there is none.
 const dlBox=document.querySelector("[data-xb-downloads]");
 if(dlBox&&!onPreview)fetch(`${api}/content?kind=DOWNLOAD&locale=${lang}`).then(r=>r.ok?r.json():{items:[]}).then(({items})=>{
  const list=(items||[]).filter(i=>i.url);if(!list.length)return;
  const size=n=>n?(n>=1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB"):"";
  const dl='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>';
  dlBox.innerHTML=list.map((i,n)=>{const type=(i.fileType||(String(i.url).match(/\.([a-z0-9]+)(?:$|\?)/i)||[])[1]||"").toUpperCase(),meta=[type,size(i.fileSizeBytes)].filter(Boolean).join(" · ");
   return `<li><span class="xb-cover ${["is-brochure","is-invite","is-plan"][n%3]}" aria-hidden="true"><b>IMDX <i>2027</i></b><span class="xb-cover-title">${esc(i.title)}</span></span><div><h3>${esc(i.title)}</h3>${i.summary?`<p>${esc(i.summary)}</p>`:""}${meta?`<small class="xb-dl-meta">${esc(meta)}</small>`:""}`+
    `<a class="xb-btn-o" href="${esc(dlHref(i.url))}" download aria-label="${esc(L("Download ","下载 ")+i.title+(meta?" ("+meta+")":""))}">${dl}<span>${L(type==="PDF"?"Download PDF":"Download",type==="PDF"?"下载PDF":"下载")}</span></a></div></li>`}).join("");
  dlBox.closest(".xb-dl-sec")?.classList.remove("is-empty")}).catch(()=>{});

 // Booths are arranged with the exhibition PIC: WhatsApp / WeChat buttons from CMS › Exhibition › PIC contacts (never hardcoded).
 const pic=document.querySelector("[data-booth-pic]");
 if(pic&&!onPreview)fetch(`${api}/booth-contact`,{cache:"no-store"}).then(r=>r.ok?r.json():null).then(c=>{
  if(!c?.available)return;
  // The server sends the contact only to signed-in customers with complete details; everyone else signs in or registers first.
  if(c.access!=="OK"){const login=c.access==="LOGIN",next=encodeURIComponent((lang==="zh"?"/zh":"")+"/exhibitors/#booth-contact");
   pic.innerHTML=`<p>${login?L("Sign in or create an account to contact our exhibition PIC.","请先登录或注册账户，再联系展会负责人。"):L("Complete your details to see the contact of our exhibition PIC.","请先完善您的资料，再查看展会负责人的联系方式。")}</p><div class="booth-pic-actions">`+
    (login?`<a class="booth-pic-login" href="/account?signup=1&next=${next}">${L("Create an account","注册账户")}</a><a class="booth-pic-login is-secondary" href="/account?next=${next}">${L("Sign in","登录")}</a>`:`<a class="booth-pic-login" href="/account?tab=booth">${L("Complete my details","完善资料")}</a>`)+`</div>`;
   pic.hidden=false;if(location.hash==="#booth-contact")pic.scrollIntoView({block:"center"});return}
  const wa=/^https:\/\/wa\.me\/\d+$/.test(c.whatsappUrl||"")?c.whatsappUrl+"?text="+encodeURIComponent(L("Hello, I would like to ask about a booth at IMDX 2027.","您好，我想咨询IMDX 2027的展位。")):"";
  pic.innerHTML=`<p>${c.name?`${L("Exhibition PIC:","展会负责人：")} <strong>${esc(c.name)}</strong>`:L("Contact our exhibition PIC","联系展会负责人")}</p><div class="booth-pic-actions">`+
   (wa?`<a class="booth-pic-wa" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">${L("Chat on WhatsApp","WhatsApp联系")}<small>${esc(c.whatsapp)}</small></a>`:"")+
   (c.wechatId?`<button type="button" class="booth-pic-wechat">${L("Copy WeChat ID","复制微信号")}<small>${esc(c.wechatId)}</small></button>`:"")+`</div><p role="status" class="booth-pic-status"></p>`;
  pic.querySelector(".booth-pic-wechat")?.addEventListener("click",async()=>{const st=pic.querySelector(".booth-pic-status");
   try{await navigator.clipboard.writeText(c.wechatId);st.textContent=L("WeChat ID copied. Open WeChat and search for it to add the PIC.","微信号已复制。请打开微信搜索并添加。")}catch{st.textContent=L("Search for this ID in WeChat: ","请在微信中搜索：")+c.wechatId}});
  pic.hidden=false;if(location.hash==="#booth-contact")pic.scrollIntoView({block:"center"})}).catch(()=>{});

 // FR-010/024/026/027: contact & partnership form → lead inbox (consent required, honeypot, server validation).
 const host=document.getElementById("imdx-contact-form");
 if(host){
  host.innerHTML=`<h2>${lang==="zh"?"发送留言":"Send us a message"}</h2>
  <form novalidate class="imdx-lead-form">
   <label>${lang==="zh"?"咨询类型":"Topic"}<select name="leadType"><option value="CONTACT">${L("General enquiry","一般咨询")}</option><option value="EXHIBITOR">${L("Exhibiting","参展咨询")}</option><option value="PARTNER">${L("Partnership","合作伙伴")}</option><option value="SPONSOR">${L("Sponsorship","赞助")}</option></select></label>
   <label>${lang==="zh"?"姓名":"Full name"} *<input name="name" required minlength="2" maxlength="120" autocomplete="name"></label>
   <label>Email *<input name="email" type="email" required autocomplete="email"></label>
   <label>${lang==="zh"?"公司":"Company"}<input name="company" maxlength="180" autocomplete="organization"></label>
   <label>${lang==="zh"?"电话":"Phone"}<input name="phone" maxlength="40" autocomplete="tel"></label>
   <label>${lang==="zh"?"留言内容":"Message"} *<textarea name="message" required minlength="10" maxlength="3000" rows="5"></textarea></label>
   <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
   <label class="consent"><input type="checkbox" name="consent" required> ${lang==="zh"?"我同意按照":"I agree to the processing of my data under the"} <a href="${lang==="zh"?"/zh/privacy/":"/privacy/"}" target="_blank" rel="noopener">${lang==="zh"?"隐私声明处理我的数据":"privacy notice"}</a>. *</label>
   <p class="form-status" role="status" aria-live="polite"></p>
   <button type="submit" class="btn btn-orange">${lang==="zh"?"发送":"Send message"} <span>↗</span></button>
  </form>`;
  const form=host.querySelector("form"),status=host.querySelector(".form-status");
  if(topic&&["CONTACT","EXHIBITOR","PARTNER","SPONSOR"].includes(topic))form.elements.namedItem("leadType").value=topic;
  form.addEventListener("submit",async e=>{e.preventDefault();
   form.querySelectorAll("[aria-invalid]").forEach(el=>el.removeAttribute("aria-invalid"));
   if(onPreview){status.textContent=L("This static preview cannot send messages. Please use the official event domain.","此静态预览无法发送留言，请使用官方活动网站。");return}
   const fd=new FormData(form),u=utm();
   const body={leadType:fd.get("leadType"),name:fd.get("name"),email:fd.get("email"),message:fd.get("message"),consent:fd.get("consent")==="on",
    ...(fd.get("company")?{company:fd.get("company")}:{}),...(fd.get("phone")?{phone:fd.get("phone")}:{}),...(fd.get("website")?{website:fd.get("website")}:{}),
    ...(u.utm_source?{utmSource:u.utm_source}:{}),...(u.utm_medium?{utmMedium:u.utm_medium}:{}),...(u.utm_campaign?{utmCampaign:u.utm_campaign}:{})};
   if(!body.consent){body.consent=undefined}
   const btn=form.querySelector("button");btn.disabled=true;status.textContent=lang==="zh"?"正在发送…":"Sending…";
   try{const r=await fetch(`${api}/leads`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));
    if(r.ok){form.reset();status.textContent=`${j.message} Reference: ${j.reference}`;}
    else if(j.issues){j.issues.forEach(i=>form.elements.namedItem(i.field)?.setAttribute("aria-invalid","true"));status.textContent=j.issues.map(i=>i.message).join(" · ");}
    else status.textContent=j.message||L("Sorry, the message could not be sent.","抱歉，留言发送失败。");
   }catch{status.textContent=L("Network error — please try again.","网络错误，请重试。")}finally{btn.disabled=false}
  });
 }

 // FR-014/FR-110: exhibitor directory (approved names only, booth numbers from assignments).
 const dir=document.querySelector("[data-exhibitor-directory]");
 if(dir&&!onPreview){const list=dir.querySelector("ul"),search=dir.querySelector("input"),cat=dir.querySelector("select"),empty=dir.querySelector("[data-empty]");
  const load=async()=>{try{const q=new URLSearchParams({q:search.value,category:cat.value});const r=await fetch(`${api}/exhibitors?${q}`);if(!r.ok)return;const j=await r.json();
   if(cat.options.length<=1)j.categories.forEach(c=>cat.add(new Option(c,c)));
   list.innerHTML=j.exhibitors.map(e=>`<li class="cms-partner"><strong>${esc(e.name)}</strong><span>${e.boothNo?L("Booth","展位")+" "+esc(e.boothNo):""}${e.halls.length?" · "+L("Hall","展馆")+" "+esc(e.halls.join(", ")):""}</span></li>`).join("");
   empty.hidden=j.exhibitors.length>0;dir.hidden=false}catch{}};
  let t;search.addEventListener("input",()=>{clearTimeout(t);t=setTimeout(load,250)});cat.addEventListener("change",load);load()}

 // FR-013: published news with date and simple pagination.
 const news=document.querySelector("[data-news-list]");
 if(news&&!onPreview){(async()=>{try{const r=await fetch(`${api}/content?kind=NEWS&locale=${lang}`);if(!r.ok)return;const {items}=await r.json();if(!items.length)return;
  let page=0;const per=6,ul=news.querySelector("ul"),more=news.querySelector("button");
  const show=()=>{ul.innerHTML+=items.slice(page*per,(page+1)*per).map(i=>`<li class="cms-news"><time datetime="${esc(i.publishedAt)}">${new Date(i.publishedAt).toLocaleDateString(lang==="zh"?"zh-CN":"en-GB",{timeZone:"Asia/Jakarta",dateStyle:"long"})}</time><h3>${i.url?`<a href="${esc(i.url)}">${esc(i.title)}</a>`:esc(i.title)}</h3>${i.summary?`<p>${esc(i.summary)}</p>`:""}</li>`).join("");page++;more.hidden=page*per>=items.length};
  more.addEventListener("click",show);show();news.hidden=false}catch{}})()}


 // CMS editable fields: text/links/images inside designed sections and the shared header/footer carry data-cms-f keys
 // (stamped in the HTML). Overrides are applied as TEXT nodes only; "rich" fields understand new line, *em*, **strong**.
 const cmsSafe=u=>typeof u==="string"&&(/^\/[A-Za-z0-9/_\-.#?=&%]*$/.test(u)||/^https:\/\//.test(u)||/^mailto:/.test(u))?u:"";
 const cmsRich=v=>{const f=document.createDocumentFragment();String(v).split("\n").forEach((line,i)=>{if(i)f.append(document.createElement("br"));
  line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).forEach(part=>{if(!part)return;const m=part.match(/^(\*\*?)([^*]+)\1$/);if(m){const e=document.createElement(m[1].length===2?"strong":"em");e.textContent=m[2];f.append(e)}else f.append(part)})});return f};
 const applyFields=(fields,manifest)=>{if(!fields||typeof fields!=="object")return;
  document.querySelectorAll("[data-cms-f]").forEach(node=>{const v=fields[node.dataset.cmsF];if(!v)return;
   if(node.tagName==="IMG"){if(cmsSafe(v.src)){node.src=cmsSafe(v.src);node.removeAttribute("srcset")}if(typeof v.alt==="string")node.alt=v.alt;return}
   if(typeof v.text==="string"){const mode=v.mode||"plain";
    if(mode==="rich")node.replaceChildren(cmsRich(v.text));
    else if(mode==="own"){const ts=[...node.childNodes].filter(n=>n.nodeType===3&&/[\p{L}\p{N}]/u.test(n.nodeValue));if(ts.length){const lead=ts[0].nodeValue.match(/^\s*/)[0],trail=ts[0].nodeValue.match(/\s*$/)[0];ts[0].nodeValue=lead+v.text+trail;ts.slice(1).forEach(n=>n.nodeValue=" ")}}
    else node.textContent=v.text}
   if(node.tagName==="A"&&cmsSafe(v.href)){node.setAttribute("href",cmsSafe(v.href));
    // Footer social icons stay inactive until the organizer sets the official URL in the CMS; then they open in a new tab.
    if(node.dataset.social){node.target="_blank";node.rel="noopener noreferrer";node.title=node.textContent.trim()}}})};
 window.IMDX_applyCmsFields=applyFields;
 // Site-wide header/footer fields (page key "site"), independent of the page layout.
 (async()=>{if(onPreview)return;const preview=new URLSearchParams(location.search).get("cmsPreview")==="1";try{
  const r=preview?await fetch(`${api.replace(/\/public$/,"/admin")}/pages/site?locale=${lang}`,{credentials:"same-origin",cache:"no-store"}):await fetch(`${api}/pages/site?locale=${lang}`);
  if(r.ok){const j=await r.json();applyFields((preview?j.draft:j.layout)?.fields)}}catch{}})();

 // CMS pages & layout: published layout (or staff draft preview) reorders/hides designed sections and adds blocks.
 // Content is inserted as TEXT only (no HTML from the CMS), links limited to site paths/https/mailto.
 (async()=>{
  const key=document.body.dataset.cmsPage;if(!key||onPreview)return;
  const preview=new URLSearchParams(location.search).get("cmsPreview")==="1";
  let layout=null;
  try{
   if(preview){const r=await fetch(`${api.replace(/\/public$/,"/admin")}/pages/${key}?locale=${lang}`,{credentials:"same-origin",cache:"no-store"});if(r.ok)layout=(await r.json()).draft;
    const bar=document.createElement("div");bar.className="cms-preview-bar";bar.setAttribute("role","status");bar.textContent=r.ok?"PREVIEW — unpublished draft (only visible to signed-in CMS staff)":"Preview needs a CMS sign-in.";document.body.prepend(bar)}
   else{const r=await fetch(`${api}/pages/${key}?locale=${lang}`);if(r.ok)layout=(await r.json()).layout}
  }catch{}
  if(!layout||!Array.isArray(layout.blocks))return;
  applyFields(layout.fields);
  if(layout.seo?.title)document.title=layout.seo.title;
  if(layout.seo?.description){let m=document.querySelector('meta[name="description"]');if(!m){m=document.createElement("meta");m.name="description";document.head.append(m)}m.content=layout.seo.description}
  const safe=u=>typeof u==="string"&&(/^\/[A-Za-z0-9/_\-.#?=&%]*$/.test(u)||/^https:\/\//.test(u)||/^mailto:/.test(u))?u:"";
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
  const para=(body)=>{const f=document.createDocumentFragment();String(body||"").split(/\n\s*\n/).forEach(chunk=>{const lines=chunk.split("\n");if(lines.every(l=>/^\s*-\s+/.test(l))){const ul=el("ul");lines.forEach(l=>ul.append(el("li","",l.replace(/^\s*-\s+/,""))));f.append(ul)}else if(chunk.trim())f.append(el("p","",chunk.trim()))});return f};
  const link=(href,label,cls)=>{const a=el("a",cls||"btn btn-orange",label);a.href=safe(href)||"#";return a};
  const img=(u,alt)=>{if(!safe(u))return null;const i=el("img");i.src=safe(u);i.alt=alt||"";i.loading="lazy";return i};
  const render=b=>{const d=b.data||{},sec=el("section","container section cms-block cms-block-"+b.type);sec.dataset.cmsCustom=b.id;
   if(b.type==="hero"){if(d.eyebrow)sec.append(el("span","eyebrow",d.eyebrow));if(d.title)sec.append(el("h2","",d.title));if(d.subtitle)sec.append(el("p","",d.subtitle));const i=img(d.imageUrl,d.imageAlt);if(i)sec.append(i);if(d.ctaLabel)sec.append(link(d.ctaHref,d.ctaLabel))}
   else if(b.type==="text"){if(d.eyebrow)sec.append(el("span","eyebrow",d.eyebrow));if(d.heading)sec.append(el("h2","",d.heading));sec.append(para(d.body))}
   else if(b.type==="cards"){if(d.heading)sec.append(el("h2","",d.heading));const ul=el("ul","cms-list");(d.items||[]).forEach(it=>{const li=el("li","cms-partner");const i=img(it.imageUrl,it.imageAlt);if(i)li.append(i);const t=el("strong","",it.title);if(safe(it.href)){const a=el("a");a.href=safe(it.href);a.append(t);li.append(a)}else li.append(t);if(it.text)li.append(el("p","",it.text));ul.append(li)});sec.append(ul)}
   else if(b.type==="cta"){if(d.heading)sec.append(el("h2","",d.heading));if(d.text)sec.append(el("p","",d.text));if(d.buttonLabel)sec.append(link(d.buttonHref,d.buttonLabel))}
   else if(b.type==="image"){const fig=el("figure");const i=img(d.imageUrl,d.imageAlt);if(i)fig.append(i);if(d.caption)fig.append(el("figcaption","",d.caption));sec.append(fig)}
   else if(b.type==="stats"){if(d.heading)sec.append(el("h2","",d.heading));const dl=el("dl","cms-stats");(d.items||[]).forEach(it=>{const w=el("div");w.append(el("dt","",it.label),el("dd","",it.value));dl.append(w)});sec.append(dl)}
   else if(b.type==="faq"){if(d.heading)sec.append(el("h2","",d.heading));(d.items||[]).forEach(it=>{const det=el("details");det.append(el("summary","",it.q),el("p","",it.a));sec.append(det)})}
   else if(b.type==="list"){if(d.heading)sec.append(el("h2","",d.heading));const ul=el("ul","cms-list");ul.dataset.cmsKind=d.kind;ul.hidden=true;sec.append(ul);renderList(ul)}
   return sec};
  const container=document.querySelector("main")||document.body;
  const listed=new Set();
  for(const b of layout.blocks){
   if(b.type==="static"){const node=document.querySelector(`[data-cms-block="${CSS.escape(b.ref)}"]`);if(!node||node.hasAttribute("data-cms-fixed"))continue;listed.add(node);node.hidden=!!b.hidden;
    if(node.hidden)node.style.display="none";else node.style.removeProperty("display");
    if(node.parentElement===container||container.contains(node))container.append(node)}
   else if(!b.hidden)container.append(render(b));
  }
  // The page banner (data-cms-fixed) always stays first and visible; only its fields are edited in the CMS.
  document.querySelectorAll("[data-cms-block]").forEach(n=>{if(!listed.has(n)&&!n.hasAttribute("data-cms-fixed")){n.hidden=true;n.style.display="none"}});
  const footerNodes=[...container.querySelectorAll(":scope > footer")];footerNodes.forEach(f=>container.append(f));
  document.documentElement.dataset.cmsLayout=preview?"draft":"published";
 })();
})();
