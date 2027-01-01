import {guardDialog} from './dialog-back.mjs';
import {resultMissions} from './result-missions.mjs';
import {msg,language} from './locale.mjs';
// The same result card serves as a modal for a fresh finish and as an inline record.
export function createPuzzleFinale(section) {
  const card = section.querySelector('#puzzle-result');
  const title = card.querySelector('#puzzle-result-title');
  const stars = card.querySelector('#puzzle-stars');
  const reopen = section.querySelector('#puzzle-reopen-result');
  const next = card.querySelector('#puzzle-next');
  const retry = card.querySelector('#puzzle-retry');
  const placeholder = document.createComment('puzzle result');
  const dialog = document.createElement('dialog');
  dialog.className = 'puzzle-finale';
  dialog.setAttribute('aria-labelledby', title.id);
  card.before(placeholder, dialog);

  const tools = document.createElement('div');
  tools.className = 'puzzle-finale-tools';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.textContent = msg('연출 건너뛰기');
  const close = document.createElement('button');
  close.type = 'button';
  close.classList.add('result-dismiss');
  close.textContent = msg('닫기');
  tools.append(skip, close);

  // Keep the original controls and reward links so keyboard, share and undo still work.
  const compact=!!window.runway;
  let details,arrangeDetails,positionPrize;
  if(compact){
    dialog.classList.add('round-sheet');
    const en=language==='en';
    const main=document.createElement('div'),stats=document.createElement('div');
    main.className='round-main';
    stats.className='round-stats';
    stats.innerHTML='<strong id="round-score"></strong><span id="round-payment" role="status"></span>';
    const missing=document.createElement('div');
    missing.id='round-missing';
    main.append(card.querySelector('.finish-stage'),stats,missing);
    const actions=card.querySelector('.result-actions');
    const more=document.createElement('div');
    more.className='round-more';
    details=document.createElement('details');
    details.className='round-details';
    const summary=document.createElement('summary');
    summary.textContent=en?'Details & styles':'상세 기록과 추천 의상';
    details.append(summary,more);
    const share=card.querySelector('#puzzle-share-status'),copy=card.querySelector('#puzzle-share-copy');
    for(const child of [...card.children]){
      if(![actions,share,copy].includes(child))more.append(child);
    }
    card.replaceChildren(main,actions,details,share,copy);
    // Keep a single accessible title and the same star, award and action nodes.
    // Restore them synchronously on close so another round can render immediately.
    const goals=card.querySelector('#puzzle-result-objectives');
    const prize=card.querySelector('#result-prize');
    const prizeMark=document.createComment('outfit preview');
    prize.before(prizeMark);
    // Keep the original try-on link, preview canvas and return-to-stage route.
    positionPrize=()=>{
      if(card.hasAttribute('data-next-piece')&&!details.open)main.append(prize);
      else if(prize.parentElement===main)prizeMark.after(prize);
    };
    const positions=[title,stars,actions,goals].map(node=>{
      const mark=document.createComment('summary');
      node.before(mark);
      return [node,mark];
    });
    arrangeDetails=expanded=>{
      if(expanded===card.classList.contains('show-details'))return;
      card.classList.toggle('show-details',expanded);
      positionPrize();
      if(expanded){
        skipAnimation();
        tools.prepend(title);
        stats.prepend(stars);
        if(card.classList.contains('quest-won'))card.append(goals);
        card.append(actions);
      }else{
        for(const [node,mark] of positions)mark.after(node);
      }
      dialog.scrollTop=0;
      details.scrollTop=0;
    };
    details.ontoggle=()=>arrangeDetails(dialog.open&&details.open);
  }
  function updateSummary(state){
    if(!compact||state.status==='playing')return;
    card.removeAttribute('data-next-piece');
    positionPrize();
    card.querySelector('#round-choose')?.remove();
    const won=state.status==='won';
    card.classList.toggle('quest-won',won&&state.mode==='quest');
    if(!won)details.querySelector('summary').textContent=language==='en'?'Goals & tips':'목표와 공략 보기';
    else details.querySelector('summary').textContent=language==='en'?'Details & styles':'상세 기록과 추천 의상';
    const score=card.querySelector('#round-score'),payment=card.querySelector('#round-payment');
    score.textContent=state.score.toLocaleString()+(language==='en'?' pts':'점');
    payment.hidden=!won;
    if(!won)payment.textContent='';
    const missing=card.querySelector('#round-missing');
    missing.hidden=won;
    if(!won){
      missing.textContent=[...card.querySelectorAll('.unmet-goal')].map(li=>
        li.querySelector('span').textContent+' · '+li.querySelector('strong').textContent).join('  /  ');
    }
  }

  function showProgress(goal,firstShoes){
    if(!compact||!goal)return;
    const prize=card.querySelector('#result-prize');
    const en=language==='en';
    const remaining=goal.target-goal.done;
    const stars=goal.unit==='★';
    const label=prize.querySelector('small');
    const count=prize.querySelector('b');
    const name=prize.querySelector('strong');
    if(firstShoes){
      label.textContent=en?'First shoes in '+remaining+(remaining===1?' star':' stars'):'첫 신발까지 별 '+remaining+'개';
      details.querySelector('summary').textContent=en?'About region stars & details':'지역 별이란? · 상세 기록';
    }
    if(stars)count.textContent=(en?'Region stars ':'지역 별 ')+goal.done+'/'+goal.target;
    if(firstShoes)prize.setAttribute('aria-label',[label.textContent,name.textContent,count.textContent,en?'Try on':'입어보기'].join(' · '));
    card.setAttribute('data-next-piece','');
    positionPrize();
  }

  // Only animate the increase in the saved record. Reopens, retries with
  // the same score, and progress based on stages have no stars to transfer.
  function flyStars(gain){
    if(!gain||!dialog.classList.contains('is-celebrating'))return;
    const target=card.querySelector('.just-unlocked .avatar-reward-art, #result-prize:not([hidden])[data-progress=stars] .sewn-sample');
    if(!target||!target.offsetWidth)return;
    const box=target.getBoundingClientRect();
    if(box.top>=dialog.getBoundingClientRect().bottom)return;
    const dest=card.getBoundingClientRect();
    const earned=[...stars.querySelectorAll('.earned-star')].slice(-gain);
    earned.forEach((star,index)=>{
      const from=star.getBoundingClientRect();
      const dot=document.createElement('span');
      dot.className='star-flight';
      dot.textContent='★';
      dot.setAttribute('aria-hidden','true');
      const x=from.left+from.width/2,y=from.top+from.height/2;
      dot.style.left=(x-dest.left)+'px';
      dot.style.top=(y-dest.top)+'px';
      dot.style.setProperty('--dx',(box.left+box.width/2-x)+'px');
      dot.style.setProperty('--dy',(box.top+box.height/2-y)+'px');
      dot.style.animationDelay=(.42+.11*index)+'s';
      dot.onanimationend=()=>dot.remove();
      card.append(dot);
    });
  }
  function skipAnimation() {
    for(const dot of card.querySelectorAll('.star-flight'))dot.remove();
    dialog.classList.remove('is-celebrating');
    skip.hidden = true;
  }

  function dismiss(restoreFocus = false) {
    if (!dialog.open) return;
    if(details){details.open=false;arrangeDetails(false);}
    dialog.close();
    if (next.parentElement === card) retry.before(next);
    placeholder.after(card);
    tools.querySelector('.result-mission')?.remove();
    tools.remove();
    skipAnimation();
    if (restoreFocus && !section.hidden && !reopen.hidden) {
      reopen.focus({preventScroll: true});
    }
  }

  function open(celebrate = false) {
    if (dialog.open || card.hidden || section.hidden || document.hidden) return;
    if (!dialog.showModal) {
      card.scrollIntoView({block: 'nearest'});
      title.focus({preventScroll: true});
      return;
    }
    dialog.append(card);
    card.prepend(tools);
    // Use the actual link so keyboard order matches the visible stage flow.
    // Losses keep their unmet objectives and undo action first.
    if(details)details.open=false;
    if (!compact&&card.hasAttribute('data-cleared')) card.querySelector('#stage-unlock').after(next);
    const animate = celebrate && !document.body.classList.contains('gentle') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    skip.hidden = !animate;
    dialog.classList.toggle('is-celebrating', animate);
    dialog.showModal();
    if(compact&&card.querySelector('#round-payment[data-status="paid"]:not([hidden])'))resultMissions(close);
    if(compact)guardDialog(dialog,reopen);
    dialog.scrollTop = 0;
    title.focus({preventScroll: true});
  }

  function setStars(symbols, label) {
    stars.classList.toggle('is-message', !/^[★☆]+$/.test(symbols));
    if (!/^[★☆]+$/.test(symbols)) {
      stars.removeAttribute('role');
      stars.removeAttribute('aria-label');
      stars.textContent = symbols;
      return;
    }
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', label);
    stars.replaceChildren(...Array.from(symbols, (symbol, index) => {
      const star = document.createElement('span');
      star.className = symbol === '★' ? 'earned-star' : 'empty-star';
      star.style.setProperty('--star-index', index);
      star.setAttribute('aria-hidden', 'true');
      star.textContent = symbol;
      return star;
    }));
  }

  skip.addEventListener('click', () => {
    skipAnimation();
    title.focus({preventScroll: true});
  });
  close.addEventListener('click', () => dismiss(true));
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss(true);
  });
  dialog.addEventListener('animationend', event => {
    if (event.animationName === 'puzzle-finale-arrive' && !skip.hidden) {
      if (document.activeElement === skip) title.focus({preventScroll: true});
      skip.hidden = true;
    }
  });
  reopen.addEventListener('click', () => open());
  window.addEventListener('hashchange', () => dismiss());
  return {open, dismiss, setStars, flyStars, updateSummary, showProgress};
}
