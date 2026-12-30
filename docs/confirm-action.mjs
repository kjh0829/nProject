import {guardDialog} from './dialog-back.mjs';
import {language} from './locale.mjs';

// Keep the caller's modal open and give focus back to its trigger on cancel.
export function confirmAction(message,action){
 const dialog=document.createElement('dialog');
 dialog.className='action-confirm';
 dialog.setAttribute('aria-labelledby','action-question');
 const question=document.createElement('h2');
 question.id='action-question';
 question.textContent=message;
 const form=document.createElement('form');
 form.method='dialog';
 for(const [value,label] of [['cancel',language==='en'?'Cancel':'취소'],['ok',action]]){
  const b=document.createElement('button');
  b.value=value;b.textContent=label;b.autofocus=value==='cancel';
  form.append(b);
 }
 dialog.append(question,form);
 (document.fullscreenElement||document.body).append(dialog);
 const cancel=()=>dialog.close('cancel');
 window.addEventListener('hashchange',cancel);
 return new Promise(resolve=>{
  dialog.onclose=()=>{
   window.removeEventListener('hashchange',cancel);
   dialog.remove();
   resolve(dialog.returnValue==='ok');
  };
  const opener=document.activeElement;
  dialog.showModal();
  if(globalThis.runway)guardDialog(dialog,opener);
 });
}
