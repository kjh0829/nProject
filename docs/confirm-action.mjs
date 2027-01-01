import {guardDialog} from './dialog-back.mjs';
import {language} from './locale.mjs';

// Keep the caller's modal open and give focus back to its trigger on cancel.
export function confirmAction(message,action,{id,acceptId,opener=document.activeElement,cancelLabel,content}={}){
 const dialog=document.createElement('dialog');
 dialog.className='action-confirm';
 if(id)dialog.id=id;
 dialog.setAttribute('aria-labelledby','action-question');
 const question=document.createElement('h2');
 question.id='action-question';
 question.textContent=message;
 const form=document.createElement('form');
 form.method='dialog';
 for(const [value,label] of [['cancel',cancelLabel||(language==='en'?'Cancel':'취소')],['ok',action]]){
  const b=document.createElement('button');
  b.value=value;b.textContent=label;b.autofocus=value==='cancel';
  if(value==='ok'&&acceptId)b.id=acceptId;
  form.append(b);
 }
 dialog.append(question,form);
 if(content)form.before(content);
 (document.fullscreenElement||document.body).append(dialog);
 const cancel=()=>dialog.close('cancel');
 window.addEventListener('hashchange',cancel);
 return new Promise(resolve=>{
  dialog.onclose=()=>{
   window.removeEventListener('hashchange',cancel);
   dialog.remove();
   resolve(dialog.returnValue==='ok');
  };
  dialog.showModal();
  if(globalThis.runway)guardDialog(dialog,opener);
 });
}
