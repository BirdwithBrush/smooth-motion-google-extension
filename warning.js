(() => {
 const p=new URLSearchParams(location.search),reason=p.get("reason")||"redirect",target=p.get("url")||"",from=p.get("from")||"";
 const copy={
  redirect:["Potentially unsafe redirect blocked","The page you were visiting tried to redirect you to a destination with suspicious characteristics."],
  popup:["Suspicious pop-up blocked","A new tab or window opened on a destination associated with suspicious advertising or possible impersonation."],
  clickfix:["Dangerous fake verification blocked","This page appears to be using a fake verification prompt to persuade you to paste a command. Never paste commands supplied by a website."],
  "fake-captcha":["Fake verification prompt blocked","This page requested notification permission while displaying human-verification language. Real CAPTCHA checks do not require browser notification permission."]
 };
 const [title,lead]=copy[reason]||copy.redirect;
 document.getElementById("title").textContent=title;
 document.getElementById("lead").textContent=lead;
 document.getElementById("destination").textContent=target||"(destination unavailable)";
 const score=Number(p.get("score")||0);
 document.getElementById("score").textContent=score?("Risk score: "+score+" / 100"):"Scam protection triggered";
 const list=document.getElementById("reasons");
 for(const reasonText of (p.get("why")||"").split("|").filter(Boolean)){
  const li=document.createElement("li");li.textContent=reasonText;list.append(li);
 }
 const proceed=document.getElementById("proceed");
 if(!/^https?:\/\//i.test(target))proceed.hidden=true;
 proceed.addEventListener("click",async()=>{
  proceed.disabled=true;
  const result=await chrome.runtime.sendMessage({type:"SMOOTHMOTION_ALLOW_RISK_ONCE",url:target});
  if(result?.ok)location.replace(target);else proceed.disabled=false;
 });
 document.getElementById("back").addEventListener("click",()=>{if(history.length>1)history.back();else location.replace("about:blank");});
 document.getElementById("close").addEventListener("click",()=>chrome.runtime.sendMessage({type:"SMOOTHMOTION_CLOSE_WARNING_TAB"}));
})();