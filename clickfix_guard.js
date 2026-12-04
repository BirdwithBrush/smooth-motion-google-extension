(() => {
  "use strict";
  if (window.__smoothMotionClickFixGuard) return;
  window.__smoothMotionClickFixGuard = true;
  const captchaHosts = ["challenges.cloudflare.com","hcaptcha.com","recaptcha.net","google.com","arkoselabs.com","funcaptcha.com"];
  const host = location.hostname.toLowerCase();
  if (captchaHosts.some(d => host === d || host.endsWith("." + d))) return;
  const lure = /\b(robot|human|verif\w*|captcha|cloudflare|ray id|security check|i'?m not)\b/i;
  const command = /(powershell|pwsh|mshta|cmd(?:\.exe)?\s+\/[ck]|rundll32|regsvr32|wscript|cscript|bitsadmin|certutil\s+-urlcache|\biex\b|invoke-expression|invoke-webrequest|\biwr\s|start-process|-e(nc|ncodedcommand)?\s+[a-z0-9+/=]{20,}|curl\s[^\n|]*\|\s*(ba|z)?sh|wget\s[^\n|]*\|\s*(ba|z)?sh|osascript|base64\s+(-d|--decode|-D)[^\n|]*\|\s*(ba|z)?sh)/i;
  let reported = false, lastGesture = 0, enabled = true;
  addEventListener("message",event=>{
    if(event.source===window&&event.data?.type==="SMOOTHMOTION_SCAM_STATE")enabled=event.data.enabled===true;
  });
  const report = kind => {
    if (!enabled || reported) return;
    reported = true;
    try { window.postMessage({type:"SMOOTHMOTION_SECURITY_ALERT",kind,url:location.href},"*"); } catch {}
  };
  const text = () => String(document.body?.innerText || "").slice(0,10000);
  const isClickFix = value => command.test(String(value || "")) && lure.test(text());
  const scan = () => {
    const page = text();
    const winRun = /(?:win(?:dows)?\s*(?:key\s*)?\+\s*r|\b(?:press|type|open|use)\s+(?:the\s+)?(?:windows?\s*)?run\b)/i.test(page);
    const paste = /\b(?:paste|copy\s+and\s+paste)\b/i.test(page);
    if (lure.test(page) && winRun && paste && /powershell|cmd\.exe|terminal|command/i.test(page)) report("clickfix");
    else if (/\b(?:click|press|tap)\s+(?:the\s+)?allow\b/i.test(page) && lure.test(page) && /notification|permission/i.test(page)) report("fake-captcha");
  };
  addEventListener("pointerdown",e=>{if(e.isTrusted)lastGesture=performance.now();},true);
  addEventListener("keydown",e=>{if(e.isTrusted)lastGesture=performance.now();},true);
  const patch=(object,name,wrap)=>{
    try{const native=object?.[name];if(typeof native==="function")Object.defineProperty(object,name,{configurable:true,writable:true,value:wrap(native)});}catch{}
  };
  if(window.Clipboard){
    patch(Clipboard.prototype,"writeText",native=>function(value){
      if(enabled&&isClickFix(value)){report("clickfix");return Promise.resolve();}
      return native.apply(this,arguments);
    });
    patch(Clipboard.prototype,"write",native=>function(items){
      const self=this,args=arguments;
      return (async()=>{
        try{for(const item of items||[])if(item.types?.includes("text/plain")){
          const value=await(await item.getType("text/plain")).text();
          if(enabled&&isClickFix(value)){report("clickfix");return;}
        }}catch{}
        return native.apply(self,args);
      })();
    });
  }
  patch(Document.prototype,"execCommand",native=>function(cmd){
    if(String(cmd).toLowerCase()==="copy"){
      const active=document.activeElement;
      const selected=active&&"value"in active?String(active.value).slice(active.selectionStart||0,active.selectionEnd||active.value.length):String(getSelection()||"");
      if(enabled&&isClickFix(selected)){report("clickfix");getSelection()?.removeAllRanges();return false;}
    }
    return native.apply(this,arguments);
  });
  if(window.DataTransfer)patch(DataTransfer.prototype,"setData",native=>function(format,value){
    if(enabled&&/text/i.test(format)&&isClickFix(value)){report("clickfix");return;}
    return native.apply(this,arguments);
  });
  if(window.Notification&&typeof Notification.requestPermission==="function"){
    patch(Notification,"requestPermission",native=>function(){
      if(enabled&&(lure.test(text())||performance.now()-lastGesture>2000)){report("fake-captcha");return Promise.resolve(Notification.permission==="granted"?"granted":"default");}
      return native.apply(this,arguments);
    });
  }
  const observe=()=>{
    if(!document.documentElement)return;
    scan();
    new MutationObserver(()=>{if(enabled&&!reported)scan();}).observe(document.documentElement,{subtree:true,childList:true,characterData:true});
  };
  if(document.documentElement)observe();else addEventListener("DOMContentLoaded",observe,{once:true});
})();