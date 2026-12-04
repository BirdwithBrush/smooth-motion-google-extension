const DEFAULTS = {
  mediaEnabled:true, mediaEnhancement:true, mediaStrength:35, targetFps:"auto",
  gamingEnabled:false, gameBoost:false, gameMonitor:true, pingEndpoint:"",
  adBlockEnabled:true, pausedSites:[]
};
const MULTI = new Set(["co.uk","org.uk","ac.uk","gov.uk","com.au","co.nz","co.jp","co.in","com.br","co.za","org.za","gov.za","ac.za","co.ke","com.ng","co.tz","co.ug","co.zw","co.bw","com.gh","com.eg","co.zm"]);
function siteOf(host) {
  const p=(host||"").toLowerCase().replace(/\\.$/,"").split(".");
  if(p.length<=2)return p.join(".");
  return MULTI.has(p.slice(-2).join("."))?p.slice(-3).join("."):p.slice(-2).join(".");
}
async function applyPausedSites() {
  const {pausedSites=[]}=await chrome.storage.sync.get({pausedSites:[]});
  const domains=[...new Set(pausedSites.filter(x=>typeof x==="string"&&x.includes(".")))].slice(0,100);
  const addRules=domains.length?[{id:10000,priority:100,action:{type:"allow"},condition:{initiatorDomains:domains,resourceTypes:["main_frame","sub_frame","stylesheet","script","image","font","object","xmlhttprequest","ping","csp_report","media","websocket","other"]}}]:[];
  await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds:[10000],addRules});
}
async function setupMenu(){
  try{await chrome.contextMenus.removeAll();chrome.contextMenus.create({id:"smoothmotion-hide-item",title:"Hide this item (SmoothMotion)",contexts:["all"]});}catch{}
}
chrome.runtime.onInstalled.addListener(async()=>{
  const current=await chrome.storage.sync.get(null),missing={};
  for(const [k,v] of Object.entries(DEFAULTS))if(current[k]===undefined)missing[k]=v;
  if(Object.keys(missing).length)await chrome.storage.sync.set(missing);
  await applyPausedSites();await setupMenu();
});
chrome.runtime.onStartup.addListener(()=>{applyPausedSites();setupMenu();});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="sync"&&changes.pausedSites)applyPausedSites().catch(()=>{});});
chrome.contextMenus.onClicked.addListener(async(info,tab)=>{
  if(info.menuItemId!=="smoothmotion-hide-item"||!tab?.id)return;
  const key="contextTarget:"+tab.id,stored=await chrome.storage.session.get(key),target=stored[key];
  if(!target?.selector||!target?.site)return;
  const {customHides={}}=await chrome.storage.local.get({customHides:{}});
  customHides[target.site]=[...new Set([...(customHides[target.site]||[]),target.selector])].slice(-100);
  await chrome.storage.local.set({customHides});
  try{await chrome.tabs.sendMessage(tab.id,{type:"SMOOTHMOTION_APPLY_CUSTOM_HIDES",selectors:customHides[target.site]});}catch{}
});
chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
  (async()=>{
    if(message?.type==="SMOOTHMOTION_GET_SETTINGS")return chrome.storage.sync.get(DEFAULTS);
    if(message?.type==="SMOOTHMOTION_CONTEXT_TARGET"){
      let site="";try{site=siteOf(new URL(sender.url||"").hostname);}catch{}
      if(site&&typeof message.selector==="string"&&message.selector.length<1000)
        await chrome.storage.session.set({["contextTarget:"+sender.tab?.id]:{selector:message.selector,site}});
      return {ok:true};
    }
    if(message?.type==="SMOOTHMOTION_GET_ADBLOCK_STATE"){
      let site="";try{site=siteOf(new URL(message.url||sender.url||"").hostname);}catch{}
      const [settings,local]=await Promise.all([chrome.storage.sync.get({pausedSites:[]}),chrome.storage.local.get({customHides:{}})]);
      return {site,paused:settings.pausedSites.includes(site),hiddenCount:(local.customHides[site]||[]).length};
    }
    if(message?.type==="SMOOTHMOTION_TOGGLE_SITE"){
      const site=siteOf(String(message.site||""));if(!site)return {ok:false};
      const {pausedSites=[]}=await chrome.storage.sync.get({pausedSites:[]});
      const next=pausedSites.includes(site)?pausedSites.filter(x=>x!==site):[...pausedSites,site].slice(-100);
      await chrome.storage.sync.set({pausedSites:next});await applyPausedSites();
      return {ok:true,paused:next.includes(site)};
    }
    if(message?.type==="SMOOTHMOTION_GET_CUSTOM_HIDES"){
      let site="";try{site=siteOf(new URL(sender.url||"").hostname);}catch{}
      const {customHides={}}=await chrome.storage.local.get({customHides:{}});
      return {selectors:customHides[site]||[]};
    }
    if(message?.type==="SMOOTHMOTION_CLEAR_CUSTOM_HIDES"){
      const site=siteOf(String(message.site||""));const {customHides={}}=await chrome.storage.local.get({customHides:{}});
      delete customHides[site];await chrome.storage.local.set({customHides});return {ok:true};
    }
    return {};
  })().then(sendResponse).catch(e=>sendResponse({error:String(e)}));
  return true;
});
