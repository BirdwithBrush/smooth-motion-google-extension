(() => {
  if(window.__smoothMotionAdblockContent)return;
  window.__smoothMotionAdblockContent=true;
  const selectors=[
    "ins.adsbygoogle",".adsbygoogle",'[id^="google_ads_iframe"]','[id^="div-gpt-ad"]',
    "[data-google-query-id]","[data-ad-slot]","[data-ad-client]","[data-ad-unit]","[data-adunit]",
    ".ad-slot",".ad-unit",".ad-banner",".ad-container",".ad-wrapper",".ad-placeholder",".ads-container",
    ".adsbox",".ad-leaderboard",".leaderboard-ad",".sidebar-ad",".sticky-ad",".top-ad",".dfp-ad",".gpt-ad",
    ".advertisement",'[aria-label="Advertisement" i]','iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]','iframe[src*="amazon-adsystem.com"]','iframe[id^="google_ads"]',
    'div[id^="taboola-"]',".trc_rbox_container",".OUTBRAIN",".ob-widget",'div[id^="rcjsload"]',
    '[id^="mgid_"]',".mgbox","amp-ad",'amp-embed[type="taboola"]','[id^="ezoic-pub-ad"]',
    ".ezoic-ad",'[id^="adngin-"]',".adthrive-ad",".mv-ad-box",'[id^="advads-"]','[class*="advads-"]',
    ".advads-widget",'.code-block[class*="code-block-"]',".ai-viewport-1",".ai-viewport-2",".ai-viewport-3",
    ".quads-location",".quads-ad",".a-single",".g-single",".adrotate_widgets",".bsaProContainer",".wpbr-ad",
    ".td-a-rec",".td-adspot-title",".jeg_ad",".herald-ad",".penci-google-adsense",'[id^="clever-core-ads"]',
    '[class*="clever-core-ads"]',"div[data-cl-spot]",".adnow-container"
  ];
  const style=document.createElement("style");style.id="smoothmotion-cosmetic-filters";
  style.textContent=selectors.join(",")+"{display:none!important;visibility:hidden!important}";
  (document.head||document.documentElement).appendChild(style);
  let customStyle=null, protectionActive=true;
  const applyCustom=list=>{
    if(!Array.isArray(list))return;
    let node=document.getElementById("smoothmotion-custom-hides");
    if(!node){node=document.createElement("style");node.id="smoothmotion-custom-hides";(document.head||document.documentElement).appendChild(node);}
    node.textContent=list.filter(s=>typeof s==="string"&&s.length<1000&&!/[{}<>]/.test(s)).map(s=>s+"{display:none!important}").join("\n");
  };
  const makeSelector=target=>{
    let el=target;
    if(el instanceof HTMLImageElement||el instanceof HTMLIFrameElement)el=el.closest("a")||el;
    const parts=[];
    while(el&&el.nodeType===1&&el!==document.documentElement&&parts.length<6){
      if(el.id){parts.unshift("#"+CSS.escape(el.id));break;}
      let part=el.tagName.toLowerCase();
      const classes=[...el.classList].filter(c=>/^[\w-]+$/.test(c)).slice(0,2);
      if(classes.length)part+="."+classes.map(c=>CSS.escape(c)).join(".");
      const parent=el.parentElement;
      if(parent){const same=[...parent.children].filter(x=>x.tagName===el.tagName);if(same.length>1)part+=":nth-of-type("+(same.indexOf(el)+1)+")";}
      parts.unshift(part);if(parent===document.body)break;el=parent;
    }
    return parts.join(" > ").slice(0,950);
  };
  document.addEventListener("contextmenu",e=>{
    if(!(e.target instanceof Element))return;
    const selector=makeSelector(e.target);
    if(selector)chrome.runtime.sendMessage({type:"SMOOTHMOTION_CONTEXT_TARGET",selector}).catch(()=>{});
  },true);
  const refreshProtection=async()=>{
    try{
      const [settings,state]=await Promise.all([
        chrome.runtime.sendMessage({type:"SMOOTHMOTION_GET_SETTINGS"}),
        chrome.runtime.sendMessage({type:"SMOOTHMOTION_GET_ADBLOCK_STATE",url:location.href})
      ]);
      protectionActive=settings?.adBlockEnabled!==false && !state?.paused;
      style.disabled=!protectionActive;
      if(customStyle)customStyle.disabled=!protectionActive;
    }catch{}
  };
  chrome.runtime.sendMessage({type:"SMOOTHMOTION_GET_CUSTOM_HIDES"}).then(r=>applyCustom(r?.selectors)).catch(()=>{});
  refreshProtection();
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==="sync"&&(changes.adBlockEnabled||changes.pausedSites))refreshProtection();
    if(area==="local"&&changes.customHides)chrome.runtime.sendMessage({type:"SMOOTHMOTION_GET_CUSTOM_HIDES"}).then(r=>applyCustom(r?.selectors)).catch(()=>{});
  });
  chrome.runtime.onMessage.addListener(m=>{if(m?.type==="SMOOTHMOTION_APPLY_CUSTOM_HIDES")applyCustom(m.selectors);});
})();
