(() => {
  const MULTI = new Set(["co.uk","org.uk","ac.uk","gov.uk","com.au","co.nz","co.jp","co.in","com.br","co.za","org.za","gov.za","ac.za","co.ke","com.ng","co.tz","co.ug","co.zw","co.bw","com.gh","com.eg","co.zm"]);
  const siteOf = host => {
    const p=(host||"").toLowerCase().replace(/\\.$/,"").split(".");
    if(p.length<=2)return p.join(".");
    return MULTI.has(p.slice(-2).join("."))?p.slice(-3).join("."):p.slice(-2).join(".");
  };
  const sendState = async () => {
    try {
      const s=await chrome.storage.sync.get({adBlockEnabled:true,scamProtectionEnabled:true,pausedSites:[]});
      const site=siteOf(location.hostname);
      const enabled=s.adBlockEnabled&&s.scamProtectionEnabled&&!s.pausedSites.includes(site);
      window.postMessage({type:"SMOOTHMOTION_SCAM_STATE",enabled}, "*");
    } catch { window.postMessage({type:"SMOOTHMOTION_SCAM_STATE",enabled:true},"*"); }
  };
  sendState();
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==="sync"&&(changes.adBlockEnabled||changes.scamProtectionEnabled||changes.pausedSites))sendState();
  });
  const allowed=new Set(["clickfix","fake-captcha"]);
  window.addEventListener("message",event=>{
    if(event.source!==window||event.data?.type!=="SMOOTHMOTION_SECURITY_ALERT"||!allowed.has(event.data.kind))return;
    chrome.runtime.sendMessage({type:"SMOOTHMOTION_SECURITY_ALERT",kind:event.data.kind}).catch(()=>{});
  });
})();