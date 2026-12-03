(() => {
  'use strict';
  const dictionary=window.DAMSA_I18N||{},fallback='es',selector=document.getElementById('languageSelect');
  const storageKey='hub:damsa:language:v2:'+((window.HUB_PAGE&&window.HUB_PAGE.slug)||location.pathname);
  let currentLanguage=fallback;
  function normalize(value){
    const raw=String(value||'').trim().toLowerCase().replace('_','-');
    if(raw==='zh'||raw==='zh-tw'||raw==='zh-hk'||raw==='zh-hant')return 'zh-TW';
    const short=raw.split('-')[0];return Object.hasOwn(dictionary,short)?short:'';
  }
  function safeGet(){try{return localStorage.getItem(storageKey)||'';}catch{return '';}}
  function safeSet(value){try{localStorage.setItem(storageKey,value);}catch{}}
  function initialLanguage(){
    const raw=new URLSearchParams(location.search).get('lang');
    if(raw!==null)return normalize(raw)||fallback;
    const saved=normalize(safeGet());if(saved)return saved;
    for(const value of (navigator.languages||[navigator.language])){const code=normalize(value);if(code)return code;}
    return fallback;
  }
  const translate=key=>(dictionary[currentLanguage]&&dictionary[currentLanguage][key])||(dictionary[fallback]&&dictionary[fallback][key])||key;
  function applyLanguage(language,{persist=false,updateUrl=false}={}){
    currentLanguage=normalize(language)||fallback;const t=dictionary[currentLanguage]||dictionary[fallback];
    document.documentElement.lang=currentLanguage;document.documentElement.dir='ltr';
    document.querySelectorAll('[data-i18n]').forEach(node=>{node.textContent=translate(node.dataset.i18n);});
    document.querySelectorAll('[data-i18n-aria-label]').forEach(node=>{node.setAttribute('aria-label',translate(node.dataset.i18nAriaLabel));});
    document.title=(window.HUB_PAGE&&window.HUB_PAGE.appName)||t.title;
    for(const [selectorName,value] of [['meta[name="description"]',t.description],['meta[property="og:title"]',t.title],['meta[property="og:description"]',t.description],['meta[name="twitter:title"]',t.title],['meta[name="twitter:description"]',t.description]])document.querySelector(selectorName)?.setAttribute('content',value);
    if(selector){selector.value=currentLanguage;selector.setAttribute('aria-label',t.language);}
    if(persist)safeSet(currentLanguage);
    if(updateUrl){const url=new URL(location.href);url.searchParams.set('lang',currentLanguage);history.replaceState(history.state,'',url);}
    window.dispatchEvent(new CustomEvent('damsa:language',{detail:{language:currentLanguage}}));
  }
  applyLanguage(initialLanguage());
  selector?.addEventListener('change',()=>applyLanguage(selector.value,{persist:true,updateUrl:true}));
  window.DAMSA_LANGUAGE={get current(){return currentLanguage;},apply:applyLanguage,storageKey};
})();
