(() => {
  const allowed = new Set(["clickfix","fake-captcha"]);
  window.addEventListener("message",event=>{
    if(event.source!==window||event.data?.type!=="SMOOTHMOTION_SECURITY_ALERT"||!allowed.has(event.data.kind))return;
    chrome.runtime.sendMessage({type:"SMOOTHMOTION_SECURITY_ALERT",kind:event.data.kind}).catch(()=>{});
  });
})();