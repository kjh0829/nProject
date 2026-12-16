// OIDC and Checkout are configured only on the server. Nothing is enabled by default.
import {createPublicKey,verify,createHmac,timingSafeEqual} from 'node:crypto';
const identity={
 google:{issuer:'https://accounts.google.com',auth:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',jwks:'https://www.googleapis.com/oauth2/v3/certs'},
 apple:{issuer:'https://appleid.apple.com',auth:'https://appleid.apple.com/auth/authorize',token:'https://appleid.apple.com/auth/token',jwks:'https://appleid.apple.com/auth/keys'}
};
async function json(url,options){
 const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Service unavailable');
 return r.json();
}
export function providers(env,origin){
 const all={};
 for(const [provider,cfg] of Object.entries(identity)){
  const prefix=provider.toUpperCase(),id=env[prefix+'_CLIENT_ID'],secret=env[prefix+'_CLIENT_SECRET'];
  if(!id||!secret)continue;
  const redirect=origin+'/api/callback/'+provider;
  all[provider]={
   start(state,nonce){
    const query=new URLSearchParams({client_id:id,redirect_uri:redirect,response_type:'code',scope:'openid',state,nonce});
    if(provider==='apple'){query.delete('scope');query.set('response_mode','form_post');}
    return cfg.auth+'?'+query;
   },
   async exchange(code,nonce){
    const body=new URLSearchParams({client_id:id,client_secret:secret,code,grant_type:'authorization_code',redirect_uri:redirect});
    const {id_token}=await json(cfg.token,{method:'POST',body});
    const {keys}=await json(cfg.jwks);
    return verifyIdentity(id_token,keys,cfg.issuer,id,nonce);
   }
  };
 }
 return all;
}
export function verifyIdentity(jwt,keys,issuer,id,nonce){
 const parts=jwt.split('.');
 if(parts.length!==3)throw Error('Bad token');
 const [head,body,sig]=parts;
 const parse=x=>JSON.parse(Buffer.from(x,'base64url'));
 const header=parse(head),key=keys.find(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.use||k.use==='sig'));
 if(header.alg!=='RS256'||!key||!verify('RSA-SHA256',Buffer.from(head+'.'+body),createPublicKey({key,format:'jwk'}),Buffer.from(sig,'base64url')))throw Error('Bad signature');
 const p=parse(body),now=Date.now()/1000;
 if(p.nonce!==nonce||p.iss!==issuer||p.aud!==id||!Number.isFinite(p.exp)||p.exp<=now||
    !Number.isFinite(p.iat)||p.iat>now+60||typeof p.sub!=='string'||!p.sub)throw Error('Invalid identity');
 return p.sub;
}
export function signedEvent(raw,signature,secret){
 const bits=(signature||'').split(','),stamp=bits.find(b=>b.startsWith('t='))?.slice(2);
 if(!secret||!/^\d+$/.test(stamp)||Math.abs(Date.now()/1000-Number(stamp))>300)throw Error('Expired');
 const digest=createHmac('sha256',secret).update(stamp+'.').update(raw).digest();
 if(!bits.some(v=>/^v1=[a-f0-9]{64}$/.test(v)&&timingSafeEqual(Buffer.from(v.slice(3),'hex'),digest)))throw Error('Bad signature');
 return JSON.parse(raw.toString());
}
export function shop(env,origin){
 const secret=env.STRIPE_SECRET_KEY,hook=env.STRIPE_WEBHOOK_SECRET,amount=Number(env.PRICE_KRW);
 if(!secret||!hook||!Number.isSafeInteger(amount)||amount<1000||!secret.startsWith('sk_test_'))return null;
 return {amount,hook,async checkout(uid){
  const body=new URLSearchParams({mode:'payment',client_reference_id:uid,
   success_url:origin+'/#read',cancel_url:origin+'/#read',
   'line_items[0][price_data][currency]':'krw','line_items[0][price_data][unit_amount]':String(amount),
   'line_items[0][price_data][product_data][name]':'Star Festival · Aurora frame (test)',
   'line_items[0][quantity]':'1','metadata[sku]':'aurora'});
  const session=await json('https://api.stripe.com/v1/checkout/sessions',{method:'POST',body,headers:{Authorization:'Bearer '+secret}});
  if(new URL(session.url).origin!=='https://checkout.stripe.com')throw Error();
  return session.url;
 }};
}
