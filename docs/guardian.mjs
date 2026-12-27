// One illustration spans the four fixed cells. Face and crest change with damage.
const colors=['#ff9852','#51bd93','#8b7ce4','#e575ab','#2cb6d5','#e96169','#68a2e9','#ef8baf','#ecae4d','#617ece'];
export function guardianArt(level,damage){
 const left=level.mission.target-damage;
 return `<span data-chapter="${level.chapter}" class="guardian${damage>=level.phaseAt?' enraged':''}" aria-hidden="true">${guardianPortrait(level.chapter,left<=1,damage>=level.phaseAt)}<b>♥ ${left}</b></span>`;
}
export function guardianPortrait(chapter,hurt=false,angry=false){
 const shade=colors[chapter%colors.length];
 const crest=[
  '<path d="M46 32C21 32 20 10 20 10Q43 7 46 32M45 32Q53 7 76 12Q72 32 45 32" fill="#84d46c"/>',
  '<path d="M26 29L21 8L37 18L48 3L60 18L76 8L70 30Z" fill="#ffcf52"/><path d="M49 12L54 19L49 24L43 19Z" fill="#ea5e87" stroke="none"/>',
  '<path d="M21 35Q0 19 11 5Q14 23 34 19M75 35Q96 19 85 5Q82 23 62 19" fill="#ffe5a0"/>',
  '<path d="M22 29Q30 5 48 8Q67 5 74 29L59 26L47 37L36 26Z" fill="#9ae3ff"/><path d="M48 3V28M38 15H58" stroke="#fff"/>'
 ][chapter%4];
 const eyes=hurt?'<path d="M27 45l9 5-9 4M69 45l-9 5 9 4" fill="none" stroke-linecap="round" stroke-width="4"/>':
 '<ellipse cx="32" cy="48" rx="4" ry="7"/><ellipse cx="64" cy="48" rx="4" ry="7"/><path d="M31 45h2M63 45h2" stroke="white" stroke-linecap="round"/>';
 return `<svg viewBox="0 0 96 96"><ellipse cx="48" cy="84" rx="44" ry="8" fill="#120c2a" opacity=".45"/>
 <g stroke="#392144" stroke-width="3" fill="#392144" stroke-linejoin="round">
 <path fill="${shade}" d="M10 58Q14 13 48 17Q82 13 86 58Q101 88 48 83Q-5 88 10 58"/>
 <path d="M11 60Q33 91 84 58Q89 82 48 83Q9 84 11 60" fill="#361644" opacity=".21" stroke="none"/>
 <ellipse cx="48" cy="51" rx="31" ry="23" fill="#ffefcf" stroke="none"/>
 <path d="M17 42Q21 30 33 27" stroke="#fff" stroke-width="5" opacity=".7" stroke-linecap="round"/>
 <path d="M14 41Q47 -3 82 41" fill="none" stroke="#fff8ca" stroke-width="1.7" stroke-dasharray="3 3"/>
 ${crest}<g class="guardian-eyes">${eyes}</g>
 ${angry&&!hurt?'<path d="M25 36l13 5m20 0 13-5" fill="none" stroke-linecap="round"/>':''}
 <path d="${hurt||angry?'M42 58Q48 51 54 58':'M42 54Q48 61 54 54'}" stroke-linecap="round" fill="none"/>
 <path d="M48 75Q23 59 31 82L48 77Q73 59 65 82L48 77Z" fill="${angry?'#ff6854':'#f198be'}" stroke-width="2"/>
 <circle cx="48" cy="76" r="5" fill="#ffdd82" stroke-width="2"/>
 <path d="M23 56h5m40 0h5" stroke="#ff938a" stroke-linecap="round" stroke-width="4"/>
 <ellipse cx="16" cy="72" rx="10" ry="9" fill="${shade}"/><ellipse cx="80" cy="72" rx="10" ry="9" fill="${shade}"/>
 </g></svg>`;
}
