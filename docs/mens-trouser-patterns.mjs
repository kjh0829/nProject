// Draft widths at the thigh, knee, calf and hem in the studio camera.
// The final two measurements are the height of the hem and the bias at its
// outer edge. Keep the sizes here independent from names, prices and IDs.
import {studio,tint,ink,light,brass,silver,skinTone} from './mens-pigment.mjs';
const drafts={
  moon:      [53,48,43,39,944, 8],
  vent:      [42,33,32,32,801,-13],
  meteor:    [61,56,57,51,938,17],
  facet:     [43,32,35,22,942, 0],
  cuff:      [47,42,38,37,836, 0],
  ankle:     [39,27,24,21,885,-3],
  curve:     [42,37,32,24,948,-9],
  parachute: [57,74,61,25,922, 2],
  creases:   [54,39,38,35,919, 1],
  garden:    [54,55,35,54,661, 2],
  ranger:    [53,44,29,22,932,-1],
  sailor:    [50,46,48,60,921, 7],
  tie:       [52,45,39,20,877, 0],
  tool:      [47,43,39,33,903, 5],
  breeze:    [40,26,37,56,948,13],
  polar:     [51,44,36,36,937, 5],
  hiker:     [50,49,32,27,831,-5],
  parcel:    [58,64,52,49,801,14],
  picnic:    [57,60,58,65,748,11],
  campus:    [41,32,28,25,926,-2],
  waltz:     [45,31,43,49,940,12],
  petal:     [45,39,35,31,893,-6],
  rails:     [43,39,41,22,931, 1],
  crescent:  [45,44,43,29,895, 4],
  ski:       [47,36,43,53,955,-9],
  speed:     [38,26,26,19,947, 1],
  drift:     [50,59,54,32,876, 6],
  climb:     [46,38,24,50,698,-8],
  guard:     [52,42,35,26,947,-4],
  dive:      [40,27,28,20,928,-4],
  spectrum:  [43,30,42,68,939,23],
  scholar:   [56,50,44,43,880,-3],
  knots:     [48,48,39,21,816,-5],
  trail:     [41,28,32,57,946,-11],
  baker:     [48,42,37,34,871,-4],
  lantern:   [58,66,69,30,865,-1],
  scout:     [44,34,27,24,768, 0],
  sprout:    [62,67,54,30,776, 1],
  glider:    [58,51,32,56,702,17],
  rays:      [47,31,40,63,924,-8],
  reef:      [41,24,20,33,655,-6],
  bloom:     [57,58,65,26,901,-2],
  uniform:   [50,40,27,23,888, 0],
  forge:     [56,57,51,44,943,-6],
  slice:     [42,36,37,31,850, 0],
  harvest:   [55,53,48,36,862, 0],
  rink:      [39,26,23,20,893, 4],
  pilot:     [51,56,39,22,939,-6],
  chaps:     [42,34,38,49,937,-19],
  ripple:    [60,51,60,65,908,13]
};
const tones={
  moon:'#4f5b95',vent:'#b35756',meteor:'#564179',facet:'#876192',cuff:'#885b44',ankle:'#c1994d',curve:'#38655b',
  parachute:'#657fa9',creases:'#7c5144',garden:'#549570',ranger:'#2f6662',sailor:'#315675',tie:'#b6637d',tool:'#884840',
  breeze:'#567dc4',polar:'#496789',hiker:'#51634c',parcel:'#785075',picnic:'#c68891',campus:'#303858',waltz:'#554075',
  petal:'#933756',rails:'#715347',crescent:'#6366a3',ski:'#8ba9cd',speed:'#524568',drift:'#5274a3',climb:'#4b7166',
  guard:'#8cabc9',dive:'#254159',spectrum:'#625590',scholar:'#4c4867',knots:'#75415e',trail:'#353058',baker:'#8b5545',
  lantern:'#3e487b',scout:'#526454',sprout:'#487f6e',glider:'#467692',rays:'#304967',reef:'#3c7296',bloom:'#b15474',
  uniform:'#444278',forge:'#6e5548',slice:'#ad7c2d',harvest:'#8b4c40',rink:'#7199bb',pilot:'#405674',chaps:'#653c34',ripple:'#4866a5'
};
const shadows='#1c102b4d',shine='#fffcf436',pearl='#ffedd6',sea='#85dfdb',peach='#fb9d88';
const bareAnkle=new Set(['slice','harvest','ankle','rink','uniform','baker','scholar','vent']);
const kneeShorts=new Set(['garden','glider','climb','reef','picnic','parcel','scout','sprout']);

export function trouserPattern(cut){
  const [,,,width,end,bias]=drafts[cut];
  return {tone:tones[cut],end:end+Math.abs(bias)+7,overShoe:width>=35&&end>=920,
    sock:end<923&&!bareAnkle.has(cut)?(kneeShorts.has(cut)?'#ede2ce':'#3e3449'):null,
    paint(c,h,skin,card){
      if(!card&&bareAnkle.has(cut))ankles(c,skin);
      for(const near of [false,true])leg(c,h,cut,near);
      finish(c,h,cut);
    }};
}

// The crop on these styles deliberately exposes the real complexion between
// the cuff and the chosen shoe. Never bake that colour into a shop thumbnail.
function ankles(c,skin){
  const {silk,fill,line}=studio(c),mid=skinTone(skin),edge=tint(mid,-.69);
  fill('M226 743L271 750Q247 819 245 950H207Q204 864 226 743Z',silk(212,862,251,867,mid,.16),edge);
  fill('M361 749L409 741Q398 865 406 950H368Q369 856 361 749Z',silk(366,853,407,851,mid,.17),edge);
  line('M218 831Q216 861 216 887M374 828L375 882',light,2.1,.3);
}

// U runs from -1 at the inseam to +1 at the outer seam. V is measured on
// the common y axis. The weight-bearing and turned legs have different axes.
function draft(near,[thigh,knee,calf,width,end,bias]){
  const direction=near?-1:1;
  const widths=[[544,near?46:42]];
  if(end>635)widths.push([615,thigh]);
  if(end>722)widths.push([700,knee]);
  if(end>820)widths.push([796,calf]);
  widths.push([end,width]);
  function point(u,v){
    let i=1;
    while(i<widths.length-1&&widths[i][0]<v)i++;
    const [a,w]=widths[i-1],[b,W]=widths[i];
    const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
    const half=w+(W-w)*(t*t*(3-2*t));
    const center=near?302-.26*(v-544)+.00020*Math.max(0,v-612)**2:385+.011*(v-640);
    return [center+direction*u*half,v];
  }
  const p=(u,v)=>point(u,v).join(' ');
  const path=(...stops)=>'M'+stops.map(([u,v])=>p(u,v)).join('L');
  const bottom=(u,offset=0)=>end+bias*u+offset;
  function edge(out){
    const nodes=[];
    for(let i=1;i<widths.length;i++){
      const a=widths[i-1][0],b=i===widths.length-1?bottom(out):widths[i][0];
      nodes.push([p(out,a),p(out,a+(b-a)*.33),p(out,b-(b-a)*.33),p(out,b)]);
    }
    return (out>0?nodes:nodes.reverse().map(n=>n.reverse())).map(n=>'C'+n.slice(1).join(' ')).join('');
  }
  const cap=near?'M349 544L355 442L293 443Q271 489 ':'M343 544L339 441L395 440Q410 472 ';
  const outline=cap+p(1,544)+edge(1)+'Q'+p(0,end+6)+' '+p(-1,bottom(-1))+edge(-1)+'Z';
  return {p,path,bottom,end,point,outline,near};
}
function leg(c,h,cut,near){
  const {line,fill,silk,stud,star}=studio(c);
  const {p,path,bottom,end:y,point,outline}=draft(near,drafts[cut]);
  const edge=tint(h,-.76),deep=tint(h,-.43),hi=tint(h,.48);
  const a=point(near?1:-1,Math.min(700,y-32)),b=point(near?-1:1,Math.min(700,y-32));
  const cloth=silk(a[0],a[1],b[0],b[1]+(near?(b[0]-a[0])*.21:-2),h,.25);
  fill(outline,cloth,edge,2);
  c.save();c.clip(new Path2D(outline));
  const fold=(...stops)=>fill(path(...stops)+'Z',shadows);
  const gleam=(...stops)=>fill(path(...stops)+'Z',shine);
  const seam=(d,tone=light,w=1.7)=>{line(d,edge,w+2.5,.82);line(d,tone,w,.94)};
  const band=(top,height,tone,tilt=0)=>{
    const d=path([-1.2,top-tilt],[1.2,top+tilt],[1.2,top+height+tilt],[-1.2,top+height-tilt])+'Z';
    fill(d,tone,edge,1.6);line(d,light,1.15,.51,[4,2]);
  };
  function pip(u,v,r=3,tone=brass){stud(...point(u,v),r,tone)}
  function gem(u,v,r=7,tone=light){star(...point(u,v),r,tone)}
  function pocket(u,v,w,length,tone=h){
    const [x1]=point(u-w,v),[x2]=point(u+w,v);
    const bag=path([u-w,v],[u+w,v],[u+w,v+length-9],[u+.4*w,v+length],[u-w,v+length])+'Z';
    const flap=path([u-w-.06,v-5],[u+w+.04,v-5],[u+w,v+15],[u,v+25],[u-w,v+15])+'Z';
    line(bag,edge,7,.44);fill(bag,silk(x1,v,x2,v+7,tone),edge,2);
    line(bag,pearl,1,.82,[3,2]);fill(flap,silk(x2,v,x1,v-4,tone,.44),edge,1.95);
    pip(u,v+12,4);
  }
  function pleat(u,v=y-7){
    const d=path([u,485],[u-.26,599],[u,v],[u+.1,612])+'Z';
    fill(d,shadows);line(path([u,488],[u-.03,585],[u,v]),light,1.7,.49);
  }
  function roll(height,tone=h){
    const d='M'+p(-1.15,bottom(-1,-height))+'Q'+p(0,y-height+8)+' '+p(1.15,bottom(1,-height))+
      'L'+p(1.15,bottom(1,12))+'L'+p(-1.15,bottom(-1,12))+'Z';
    const [x]=point(-1,y),[X]=point(1,y);
    fill(d,silk(x,y,X,y+7,tone,.4),edge,2);line(d,light,1.35,.67,[4,3]);
    line(path([-.72,bottom(-.72,-height+3)],[-.7,bottom(-.7,-3)]),edge,2,.52);
  }
  const zip=(u,from,to,tone=silver)=>{
    const d=path([u,from],[u,(from+to)/2],[u,to]);
    line(d,edge,8);line(d,tone,4);line(d,edge,2.2,1,[2,2]);
    seam(path([u,from],[u-.23,from+24]),tone,4);pip(u,from,3,tone);
  };
  function tape(u,start,stop,w,tone){
    const d=path([u,start],[u,(2*start+stop)/3],[u,(start+2*stop)/3],[u,stop]);
    seam(d,tone,w);line(d,light,1.5,.54);
  }

  // Shared crotch, pocket mouth, directional creases and a turned seam.
  fold([-1,518],[-.63,561],[-.46,623],[-.79,577],[-.78,637],[-1,687]);
  gleam([-.4,521],[.42,490],[.7,528],[.34,512],[-.65,587],[.21,508]);
  line('M'+p(.22,462)+'Q'+p(.42,513)+' '+p(1.05,527),edge,2.6,.83);
  line('M'+p(.14,466)+'Q'+p(.37,520)+' '+p(1.03,533),light,1.3,.53,[4,2]);
  fold([.94,517],[.66,557],[.84,629],[.34,574]);
  gleam([.42,520],[.18,572],[-.53,y-23],[.21,633],[.21,610],[.59,555]);
  if(y>=765){
    fold([-.95,650],[-.78,722],[.36,679],[-.63,714],[-.46,725],[-.83,729],[-.39,746]);
    gleam([-.91,707],[-.19,680],[-.45,699],[.52,688],[-.63,710]);
    fold([.97,y-107],[.78,y-42],[-.31,y-2],[.39,y-51],[-.54,y-26],[.61,y-68]);
    line(path([.21,y-49],[.54,y-59],[.87,y-89]),light,1.55,.37);
  }
  const hem='M'+p(-1,bottom(-1,-6))+'Q'+p(0,y+1)+' '+p(1,bottom(1,-6));
  line(hem,edge,1.9,.75);line(hem,light,1.1,.66,[4,3]);

  // Piece-specific tailoring. Keep large panels and pockets on the two
  // different faces of the leg; small metal accents stay legible on a card.
  switch(cut){
    case 'moon':
      pleat(-.32);pleat(.31);pleat(.63,718);
      fold([.58,486],[.67,794],[.93,y],[.56,y]);roll(22);
      break;
    case 'vent':
      pleat(-.25);
      fill(path([.36,y-85],[.11,y+6],[1.11,y],[1.05,y-36])+'Z',deep,edge);
      seam(path([.38,y-82],[.14,y-3]),peach,4);pip(.37,y-82,4);
      break;
    case 'meteor':
      pleat(.65);pleat(-.41);
      seam(path([.9,622],[-.74,784],[-.9,922]),hi,3);
      break;
    case 'facet':{
      const d=path([1.1,564],[-.82,643],[.53,742],[-.92,819],[.7,862],[1.17,716])+'Z';
      fill(d,deep,edge,2.5);
      fill(path([-.82,643],[.75,665],[.55,737])+'Z',hi);
      fill(path([.53,742],[-.93,819],[.8,787])+'Z',tint(h,.23));
      line(d,light,1.8,.76);roll(12);break;
    }
    case 'cuff':
      tape(.78,519,y-57,3,'#edc98c');roll(65,'#c9aa88');roll(14);
      line(path([-.43,y-53],[.71,y-53]),deep,2,.53,[3,2]);break;
    case 'ankle':
      seam(path([.7,513],[.61,626],[.48,782],[.73,862]),'#ffdfa3',2.2);
      roll(17);zip(.52,799,862,brass);break;
    case 'curve':{
      const d='M'+p(1,486)+'C'+p(-1.8,575)+' '+p(1.7,608)+' '+p(.2,704)+'S'+p(.84,846)+' '+p(.52,946);
      fill(d+'L'+p(3,959)+'L'+p(3,487)+'Z',deep);
      seam(d,'#d4d791',3);line(d,edge,1.6,.74,[3,3]);break;
    }
    case 'parachute':
      for(const v of [645,743,803,876]){
        fold([-.94,v+14],[-.3,v-17],[.74,v-13],[.22,v-9],[.96,v-2],[.82,v+33],[.49,v+7],[-.42,v+4]);
        gleam([-.61,v+2],[.29,v-36],[.02,v-9],[.73,v-22]);
        seam('M'+p(-1,v)+'Q'+p(-.2,v-14)+' '+p(1,v+6),silver,2.8);
      }
      zip(.69,562,710);roll(29);break;
    case 'creases':
      pleat(.42);pleat(-.16);roll(41);
      if(near)pocket(.43,578,.48,88);else seam(path([-.9,612],[.9,638],[.9,803]),'#dbad79',4);
      break;
    case 'garden':
      if(near)pocket(.02,527,.78,88,'#b6a574');
      else{pocket(.41,545,.55,79);zip(-.31,517,596,brass)}
      roll(24);break;
    case 'ranger':
      pocket(.31,553,.58,88);
      band(659,12,'#403835',near?9:-10);band(760,21,'#45382e');pip(.5,769,5);roll(39);break;
    case 'sailor':
      pleat(-.12);
      for(const v of [500,532,564])pip(.5,v,5);
      tape(.76,575,y-47,4,pearl);roll(39);band(y-34,6,pearl);band(y-23,4,pearl);break;
    case 'tie':
      zip(.44,523,636,brass);roll(61);band(820,19,peach);band(848,8,peach);
      break;
    case 'tool':
      tape(.64,527,y-55,2,pearl);
      if(near){
        pocket(.2,569,.61,140,'#794438');
        seam(path([.1,579],[.23,632],[.31,711]),'#efc88a',2.5);
      }else pocket(.32,540,.57,66);
      roll(34);break;
    case 'breeze':
    case 'spectrum':
    case 'rays':{
      const rainbow=cut==='spectrum';
      const bright=cut==='rays'?sea:rainbow?'#d69efa':'#b7d3ee';
      const open=rainbow?(near?611:678):cut==='rays'?576:703;
      const d=path([.86,open],[rainbow?-.79:-.28,y+5],[1.15,y+33],[1.12,open])+'Z';
      fill(d,silk(a[0],815,b[0],802,bright,.58),edge,2);
      seam(path([.86,open],[rainbow?-.79:-.28,y+5]),light,3);
      if(rainbow){
        fill(path([1,open+28],[.2,y+3],[1.11,y+6])+'Z',near?'#60bbb9':'#f0b694',light);
        band(near?570:611,18,'#d69efa',-29);
      }else if(cut==='rays'){
        for(const u of [-.53,.16,.68])seam(path([-.25,511],[u,y-18]),sea,2.6);
      }else zip(.6,541,628);
      break;
    }
    case 'polar':
      zip(.63,509,y-29);band(691,47,'#334762',-19);band(697,9,sea,-19);
      if(!near)pocket(-.07,546,.54,95);roll(18);break;
    case 'hiker':
      pocket(.34,522,.53,114);
      fill(path([-.91,692],[-.32,654],[.96,678],[.67,762],[-.55,742])+'Z',tint(h,-.3),edge,2);
      seam(path([-.91,692],[-.32,654],[.96,678]),'#c79c63',3);
      band(y-36,22,'#896447');roll(14);break;
    case 'parcel':
      tape(.61,518,y-25,12,'#deb389');pocket(.17,near?535:614,.63,124);
      if(!near)band(571,33,peach,-8);roll(38);break;
    case 'picnic':
      for(const u of [-.63,-.14,.33,.72])pleat(u);
      band(684,16,pearl);band(706,5,pearl);break;
    case 'campus':
      pleat(-.14);tape(.64,509,918,6,pearl);tape(.85,513,921,2,brass);
      for(let n=0;n<3;n++)pip(.19,854+n*22,3.8);break;
    case 'waltz':
      pleat(.03);fill(path([-.27,663],[-.12,y],[-.92,y])+'Z',deep);
      seam(path([-.27,663],[-.92,y]),'#efd0ff',2.4);
      band(899,13,'#ae89c8',14);break;
    case 'petal':
      pleat(-.55);
      fill('M'+p(.9,526)+'Q'+p(-1.14,620)+' '+p(.78,703)+'Z',tint(h,-.32));
      seam('M'+p(.84,515)+'Q'+p(-1.21,621)+' '+p(.84,700),'#fed495',2.65);
      roll(22);break;
    case 'rails':
      tape(.51,520,y-12,9,'#dc9d5b');band(657,29,'#533221',6);band(776,19,'#533221',-7);
      for(const v of [674,783])pip(.44,v,8,brass);roll(42);break;
    case 'crescent':{
      const d='M'+p(.66,522)+'Q'+p(-1.1,636)+' '+p(.86,805)+'Q'+p(-.03,665)+' '+p(.66,522)+'Z';
      fill(d,'#d1d1fa',edge,2.8);roll(29);gem(-.35,634,13);break;
    }
    case 'ski':
      band(657,48,deep,-13);band(665,11,pearl,-13);band(794,104,deep,20);zip(.68,773,912);roll(53);break;
    case 'speed':
      seam(path([.5,482],[.61,649],[-1.21,756]),peach,12);
      seam(path([.94,482],[.95,652],[-1.11,785]),pearl,4);
      band(860,11,peach,-16);break;
    case 'drift':
      fill('M'+p(.16,495)+'Q'+p(1.26,737)+' '+p(-.1,y)+'L'+p(.94,y)+'L'+p(1.23,472)+'Z',deep);
      seam('M'+p(.16,495)+'Q'+p(1.26,737)+' '+p(-.1,y),hi,3);
      zip(-.31,572,654);roll(30);break;
    case 'climb':
      tape(.51,500,y,11,'#e6ab65');pocket(.04,531,.58,78);roll(48);break;
    case 'guard':{
      const knee=path([-1.1,665],[.08,616],[1.18,661],[.91,726],[.18,772],[-.75,727])+'Z';
      fill(knee,silk(a[0],681,b[0],675,'#9eadd6',.62),ink,3.3);
      fill(path([-.96,665],[.08,616],[.24,764])+'Z','#e0faff9e',light,2);
      fill(path([.15,703],[.92,666],[.76,720],[.2,770])+'Z','#405272bb',light,2);
      seam(path([-1,663],[.13,696],[1.12,659]),light,4);
      band(569,18,deep,9);band(795,31,deep,-16);
      zip(.29,825,911);break;
    }
    case 'dive':{
      const arc='M'+p(1,510)+'C'+p(-.78,558)+' '+p(-.71,666)+' '+p(.51,700)+'L'+p(1.14,726);
      fill(arc+'Z',deep);seam(arc,sea,6);
      fill(path([.87,585],[-.16,604],[.86,635])+'Z',sea);
      band(716,53,deep,19);band(725,8,'#afe6f6',19);
      tape(.52,779,y-13,7,sea);break;
    }
    case 'scholar':
      for(const u of [-.5,.04,.52])pleat(u);
      roll(49);band(y-31,6,brass);if(near)pocket(.27,520,.6,69,'#695342');break;
    case 'knots':
      tape(.49,536,y,8,peach);band(630,20,'#fcd4c8',18);band(735,29,peach,-17);roll(37);break;
    case 'trail':
      pleat(.09);seam(path([.84,745],[-.87,y-12]),brass,5);gem(-.51,898,17);
      if(near){gem(.26,636,13);gem(.63,573,8)}else tape(.7,524,775,4,brass);break;
    case 'baker':
      roll(28,'#d4b891');band(y-19,4,deep);tape(.72,611,y-34,3,pearl);break;
    case 'lantern':
      for(const u of [-.56,.05,.65])pleat(u);
      seam('M'+p(-1,704)+'Q'+p(-.17,757)+' '+p(1.1,704),'#ebb989',4);
      roll(38);band(y-30,17,brass);break;
    case 'scout':
      pocket(0,564,.8,100,'#887154');band(687,16,'#bd6141');roll(54);break;
    case 'sprout':
      fill('M'+p(-.21,497)+'Q'+p(-1.32,652)+' '+p(.55,749)+'Q'+p(1.58,595)+' '+p(-.21,497)+'Z',deep,edge,2);
      seam(path([-.21,497],[.04,688],[.55,749]),'#bed981',3);
      seam(path([-.6,593],[.02,653],[.93,608]),'#bed981',2.25);roll(23);break;
    case 'glider':
      fill(path([-.95,524],[.81,618],[-1,665])+'Z',pearl,edge,2);
      seam(path([1,537],[-.67,641]),peach,9);roll(26);break;
    case 'reef':
      fill(path([.83,482],[-.43,586],[1.03,651])+'Z',deep,light,2);
      seam(path([.91,535],[-.17,601],[.29,651]),sea,8);roll(16);break;
    case 'bloom':
      for(const u of [-.48,.36]){
        const d='M'+p(u,497)+'Q'+p(u-1.28,643)+' '+p(u+.16,818)+'Q'+p(u+.91,611)+' '+p(u,497)+'Z';
        fill(d,tint(h,u*.57),edge);line(d,peach,2,.84);
      }
      roll(35);break;
    case 'uniform':
      pleat(-.3);tape(.49,471,868,12,'#e4be70');
      band(842,10,brass);band(862,7,brass);for(const v of [557,585,613])pip(.1,v,5);break;
    case 'forge':
      if(near){pocket(.01,557,.8,145,'#654029');zip(.62,747,864,brass)}
      else{pocket(.26,508,.64,80);band(678,75,'#864f35',-13)}
      roll(64);break;
    case 'slice':
      fill(path([.83,548],[-.86,674],[.72,769])+'Z',deep,edge,2.5);
      seam(path([.94,557],[-.57,667],[.85,764]),'#ffe69d',6);roll(35);break;
    case 'harvest':
      seam(path([.77,548],[.1,731],[.76,849]),'#f0c59e',4);roll(48);break;
    case 'rink':
      seam('M'+p(.82,486)+'Q'+p(-.54,626)+' '+p(.71,801),light,4);
      gem(.16,688,9);gem(.47,734,14);band(842,17,pearl,18);break;
    case 'pilot':
      pocket(.03,561,.66,116);zip(.37,719,867,brass);
      band(679,26,'#895337',-5);band(779,12,'#895337',8);roll(46);break;
    case 'chaps':
      fill(path([1.11,493],[-.47,626],[.27,759],[-.35,918],[1.2,966])+'Z','#78442d',edge,2);
      seam(path([1.11,493],[-.47,626],[.27,759],[-.35,921]),'#f7c789',3);
      for(let v=626;v<788;v+=25)pip(.59,v,4);break;
    case 'ripple':
      for(const u of [-.76,-.23,.21,.66]){
        const d='M'+p(u,511)+'Q'+p(u+.46,628)+' '+p(u,746)+'T'+p(u,y+10);
        seam(d,u>0?sea:'#c7c2f0',3.5);
      }
      band(861,16,deep,21);break;
  }
  c.restore();
}

// Pieces that turn around the hips, or project beyond an inseam, are put
// on after both legs. The jacket and hands still belong above this layer.
function finish(c,h,cut){
  const {fill,line,stud,silk}=studio(c),edge=tint(h,-.76);
  if(cut==='meteor'){
    const flap='M286 466L400 456Q451 579 450 683L236 547Z';
    fill('M235 545L449 675L448 698L233 554Z',shadows);
    fill(flap,silk(257,549,459,536,h,.43),edge,2.3);
    fill('M289 473L437 659L370 558L416 625L362 465Z',shadows);
    fill('M324 479L266 528L315 564L288 536Z M386 492L424 618L412 559Z',shine);
    line('M242 541L445 674',edge,10);line('M242 541L445 674',brass,4);
    for(const x of [357,379])stud(x,511,5,brass);
  }
  if(cut==='baker'||cut==='harvest'){
    const field=cut==='harvest',tone=field?'#aca268':'#d7b583';
    const apron=field?'M286 472L401 463L440 672Q352 713 227 645Z':'M286 472L399 466L425 568L295 664L253 630Z';
    fill(apron,silk(248,567,430,569,tone),edge,2.3);
    line(apron,pearl,1.6,.76,[5,3]);
    const pouch=field?'M278 571L399 583L397 649L282 629Z':'M289 513L361 521L351 584L274 564Z';
    fill(pouch,silk(282,542,398,568,h),edge,2.5);line(pouch,pearl,1.4,.87,[3,2]);
    if(field)line('M318 575L314 634M359 579L356 641',edge,2.5);
    else line('M301 536L341 541',pearl,4);
  }
  if(cut==='petal'){
    const shell='M285 469L400 464Q388 558 252 600Z';
    fill(shell,silk(258,528,387,533,h,.49),edge,2);
    line('M399 470Q386 558 253 599',brass,3.2);
    stud(372,495,5,brass);
  }
  if(cut==='tie'||cut==='knots'){
    const ribbon=cut==='tie';
    for(const [x,y,k] of ribbon?[[215,829,-1],[402,830,1]]:[[233,742,-1],[412,739,1]]){
      c.save();c.translate(x,y);c.scale(k,1);
      const tails=ribbon?'M3 0L26 42L15 38L11 47L1 6L-5 57L-10 47L-17 57L-4 0Z':'M0 0Q31 34 14 55L25 48L28 61L29 43Z';
      fill(tails,silk(-14,12,29,28,h),edge,1.8);
      fill('M1 -3Q-24 -37 -23 -5Q-22 10 0 2Q33 23 27 -9Q23 -26 1 -3Z',silk(-23,0,28,6,h,.48),edge,1.9);
      line('M-12 -5L16 -4',pearl,2);stud(1,-2,5,brass);c.restore();
    }
  }
  if(['tool','forge','garden','climb','scout'].includes(cut)){
    const loop='M281 491Q219 576 250 591Q264 593 275 545';
    line(loop,edge,12);line(loop,cut==='scout'?peach:'#c6814d',8);stud(275,545,5,brass);
  }
  if(cut==='parcel'||cut==='parachute'||cut==='pilot'){
    const sling=cut==='parcel'?'M401 492Q481 574 429 674':'M407 501Q460 595 441 654';
    line(sling,edge,12);line(sling,cut==='parcel'?peach:silver,7);line(sling,edge,1.8,.85,[3,4]);
  }
}
