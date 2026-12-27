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
 if(language!=='ko'||!HTMLScriptElement.supports?.('importmap'))return;
 const map=document.createElement('script');
 map.type='importmap';
 map.textContent=JSON.stringify({imports:{'./locales/en.mjs':'./locales/ko.mjs'}});
 document.head.append(map);
})();
