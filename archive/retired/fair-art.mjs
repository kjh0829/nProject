// Small companions designed for a 52px footprint. Only authored SVG geometry.
export function petArt(id){
 const fur=['','#ffe4aa','#f6f0ff','#96e8db'][id];
 if(!fur)return '';
 const ears=['','<path d="M17 33 16 10Q28 10 36 23M48 23Q60 9 68 10L67 34" fill="#ffb56d"/>',
  '<path d="M22 32Q5 -4 19 3 31 5 37 29M46 29Q52 2 65 3 78 -2 61 32" fill="#ecdbff"/>',
  '<path d="M38 25Q9 26 16 6Q39 8 38 25Q38 3 61 3Q63 24 38 25" fill="#7ddb88"/>'][id];
 return `<svg class="star-pet" viewBox="0 0 84 84" aria-hidden="true"><ellipse cx="42" cy="76" rx="31" ry="5" fill="#3f265632"/>
 <g stroke="#4c3253" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><g class="pet-body">${ears}
 <path d="M18 60Q4 51 5 64T26 75" fill="${fur}"/><path d="M15 52Q11 23 41 22Q72 21 69 52Q72 77 57 74Q51 73 48 71H34Q24 80 18 71Z" fill="${fur}"/>
 <ellipse cx="42" cy="49" rx="23" ry="16" fill="#fffaf0" stroke="none"/>
 <path d="M28 44v5m27-5v5" stroke-width="5"/><path d="M37 50q4 7 9 0" fill="none"/>
 <path d="M21 52h6m30 0h6" stroke="#ff9393" stroke-width="4"/>
 <path d="m42 57 3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1Z" fill="#ffbd53" stroke-width="2.3"/>
 </g></g></svg>`;
}
export function propArt(id){
 const shape=['','<path d="M22 60h42l-6 23H28Z" fill="#da8264"/><path d="M43 60V30M43 55Q13 56 11 31Q40 30 43 55M43 38Q42 9 67 9Q70 35 43 38" fill="#6bc589"/>',
  '<path d="M40 50v32m-15 2h30" stroke-width="5"/><path d="M17 47 27 16H56L66 47Z" fill="#ffd07a"/><path d="M52 49v15"/><circle cx="52" cy="66" r="3" fill="#f49162"/>',
  '<path d="M7 18H75V83H7Z" fill="#ba7964"/><path d="M13 25H69V74H13Z" fill="#704358"/><path d="M13 50H69M21 44V31M28 44V28M42 43l-6-14M57 68V56M49 68V59" stroke="#ffda87" stroke-width="5"/>'][id];
 return shape?`<svg viewBox="0 0 84 90" fill="none" stroke="#5e4159" stroke-width="3" stroke-linejoin="round">${shape}</svg>`:'';
}
