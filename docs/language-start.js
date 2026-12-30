// Run before modulepreload. Keep all translated modules synchronous, including
// cycles in the wardrobe graph on WebKit. Older browsers use the full dictionary.
(()=>{
 const requested=new URL(location.href).searchParams.get('lang');
 let language=requested;
 if(language!=='ko'&&language!=='en'){
  language='ko';
  try{if(localStorage.getItem('alchankki-language')==='en')language='en';}catch{}
 }
 document.documentElement.dataset.startLanguage=language;
 const assetMap=window.runway?.imports;
 if(window.runway){
  const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
  window.runway.phone=matchMedia(touch?'(max-width: 1024px)':'(display-mode: standalone) and (max-width: 1024px)').matches;
 }
 if(!HTMLScriptElement.supports?.('importmap')||!assetMap&&language!=='ko')return;
 const imports={...assetMap};
 if(language==='ko')imports[assetMap?'/locales/en.mjs':'./locales/en.mjs']=imports['/locales/ko.mjs']||'./locales/ko.mjs';
 const map=document.createElement('script');
 map.type='importmap';
 map.textContent=JSON.stringify({imports});
 document.head.append(map);
})();
