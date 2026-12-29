import {tint,light,ink,brass,silver} from './mens-pigment.mjs';
import {cream,tan,coal,cobbler} from './mens-footcraft.mjs';

// Opening, width, toe and heel lift in the same camera as the trouser hems.
// The front has a foreshortened heel. The far foot shows the arch under it.
const lasts={
  penny:[929,30,'square',12],petal:[934,26,'almond',7],
  oxford:[921,29,'cap',14],moccasin:[917,35,'round',9],
  point:[914,27,'point',18],bow:[926,34,'round',17],
  monk:[919,28,'square',17],tassel:[931,32,'cap',15],
  brogue:[923,30,'almond',20]
};
function leather(c,h,cut,theme){
  const [y,w,toe,lift]=lasts[cut];
  const {fill,line,oval,stud,local,silk,band,cord,buckle,bow,flower,medallion,lace,lit,shade,seam}=cobbler(c,h);
  const slim=toe==='point',cap=toe==='cap',flat=toe==='square',wide=toe==='round';
  const rise=theme?4:0;
  const floor=1017-lift*.53-rise;
  const end=slim?77:wide?64:flat?68:72;
  const heel=cut==='moccasin'?tan:coal;
  for(const side of [false,true]){
    const e=side?end:w;
    const outline=side?
      'M-26 '+y+'Q1 '+(y+12)+' 23 '+(y+1)+'Q26 950 43 958'+
        (slim?'Q68 967 78 994L50 998L21 994':'Q'+e+' 964 '+e+' '+(floor-21)+'L'+e+' '+(floor-14)+'Q44 '+floor+' 21 '+(floor-13))+
        'Q8 '+(986-lift)+' -26 '+(995-lift)+'Z':
      'M-24 '+y+'Q-1 '+(y+13)+' 25 '+y+'L24 959Q'+e+' 975 '+e+' '+(floor-15)+(flat?'V'+(floor-1)+'Q0 '+(floor+5)+' '+(-w)+' '+(floor-2):slim?'Q24 997 -6 '+floor+'Q-27 999 -27 989':'Q'+e+' '+(floor+3)+' -2 '+floor+'Q'+(-w)+' '+floor+' '+(-w)+' '+(floor-14))+'Q-27 968 -23 959Z';
    local(side?386:225,0,0,()=>{
      const welt=side?
        'M-27 '+(991-lift)+'Q0 '+(976-lift)+' 22 984L'+(e-7)+' 983L'+(e+1)+' '+(slim?994:floor-16)+'L'+(e+2)+' 1000Q56 1014 22 1005Q11 '+(1000-lift)+' -1 '+(999-lift)+'V1001L-27 999Z':
        slim?'M-27 988L21 981L20 1001Q13 1011 -7 1019Q-27 1007 -27 988Z':
        'M'+(-w-1)+' 1002Q-3 962 '+(w+1)+' 1005'+(flat?'L'+w+' 1015Q1 1020 '+(-w)+' 1014':'C'+w+' 1021 '+(-w)+' 1023 '+(-w-1)+' 1006')+'Z';
      fill(welt,silk(-w,998,e,998,heel),ink,1.7);
      c.save();c.clip(new Path2D(welt));
      line(side?'M-28 994H5Q20 1010 73 1000':flat?'M-34 1010Q0 1015 34 1010':'M-34 1003Q0 1024 34 1003',theme?brass:lit,theme?3:1.3);
      c.restore();
      fill(outline,silk(-w,972,e,969,h,slim?.42:.27),seam,1.95);
      c.save();c.clip(new Path2D(outline));
      fill(side?'M-31 981Q-2 980 22 981Q44 999 80 983V1014H-32Z':'M-38 982Q-5 1008 38 977V1019H-37Z',shade,null,1,.68);
      line(side?'M-20 939L-14 973L9 975L34 957':'M-20 938L-19 961Q-21 967 -26 971M20 934L19 962L24 972',shade,2);
      if(cap||flat){
        line(side?'M44 962Q29 973 27 993':'M-32 984Q-8 966 34 982',seam,1.65);
        line(side?'M48 961Q35 972 30 993':'M-32 987Q-8 969 34 985',lit,1.12,.86,[2.2,2]);
      }
      fill(side?'M34 981Q46 968 64 975L49 976L42 981Z':'M-23 991Q-17 977 7 982L-9 986L-15 991Z',light,null,1,slim?.83:.59);
      line(side?'M-21 948L-18 969':'M-18 967L-23 982',light,2.2,.56);
      c.restore();
      if(cut!=='petal'){
        fill(side?'M-3 945L10 '+(y-3)+'Q24 '+(y-10)+' 31 '+(y+8)+'L42 959L14 971Z':
          'M-18 959L-18 '+(y+7)+'Q-15 '+(y-11)+' 1 '+(y-6)+'Q17 '+(y-6)+' 18 '+(y+6)+'L17 960L-1 972Z',
          silk(-9,937,27,927,h,.3),seam,1.4);
      }
      const x=side?18:0,a=side?-.39:0;
      switch(cut){
        case 'point':
          fill(side?'M17 967L68 981L30 979L17 986Z':'M-24 975L-5 1005L20 966L-6 990Z',shade,seam);
          cord(side?'M-7 960L39 940':'M-23 951Q0 941 22 951',silver,5.2);
          medallion(x,948,12);
          line(side?'M28 960Q42 985 68 990':'M-17 972L-6 999L10 979',silver,1.5);
          line(side?'M-20 944L-17 969':'M-15 929L-16 941',light,1.76);
          if(theme){
            cord(side?'M-25 928Q-17 995 19 948':'M-23 940Q-34 981 0 948',brass,2.6);
            medallion(side?-18:-25,965,7,brass);
          }
          break;
        case 'bow':
          band(x,953,52,13,a);bow(x,950,a,theme?1.34:1);
          if(theme)cord(side?'M9 967Q-23 996 -32 938':'M-9 962Q-31 1001 -37 947',lit,5);
          break;
        case 'monk':
          band(x-4,938,51,14,a-.24);band(x,958,53,14,a-.24);
          buckle(x-21,951,.08,.82);buckle(x-18,969,.07,.8);
          if(theme){
            fill(side?'M-24 918Q-13 949 16 961L-18 981Z':'M21 916L19 984L1 974Z',silk(-23,938,25,942,h,.54),brass);
            stud(side?-13:15,965,4,brass);
          }
          break;
        case 'penny':
          band(x,952,55,22,a);
          local(x,952,a,()=>{
            fill('M-13 -2Q0 -12 13 -2L9 4L-10 4Z',seam);
            line('M-9 3H8',light,1.38);
          });
          break;
        case 'petal':
          line(side?'M-26 934Q-21 977 6 959T28 946':'M-24 935Q-4 1000 25 936',cream,3);
          flower(side?4:-15,958,1.23);
          if(theme)for(const [u,v] of [[-25,944],[15,967],[2,975]])flower(u,v,.7,cream);
          break;
        case 'oxford':
          lace(x-3,933,4,8,12,side?4:0,coal,3.7);
          if(theme){
            fill(side?'M-26 934L27 962L-6 974L-29 967Z':'M-26 934L22 966L-11 981Z',silk(-28,940,18,975,h,.53),brass);
            line('M-24 943L10 963',brass,2);
            stud(-13,959,4,brass);
          }
          break;
        case 'moccasin':
          cord(side?'M-19 960L-20 975Q39 995 60 978L30 959':'M-20 947Q-36 997 -4 995Q27 998 24 975L18 951',tan,4.8);
          local(0,theme?922:930,0,()=>{
            fill('M-28 6Q-36 1 -30 -6Q-23 -16 -14 -8Q-8 -15 0 -9Q12 -15 17 -9Q31 -14 32 0Q36 10 22 9Q17 14 10 9Q0 15 -7 10Q-19 16 -23 8Z',
              silk(-34,-4,32,-5,cream),tint(tan,-.5));
            for(let j=-3;j<4;j++){
              const u=j*8.6;
              oval(u,Math.sin(j*3.8)*3,6,6,cream);
              line('M'+(u-4)+' 0q1 4 6 4',tan,1.4,.56);
            }
          },1,theme?1.32:1);
          if(theme)bow(x-3,946,a,.83,tan);
          break;
        case 'tassel':
          cord(side?'M-29 945L16 955L35 940':'M-25 947Q-3 960 26 944',tan,6);
          for(const k of [-1,1])local(x+k*5,953,-k*.32,()=>{
            fill('M-3 0L-9 20L-3 19L0 25L8 19L4 0Z',silk(-9,0,9,0,theme?tan:h),seam);
            line('M-3 8L-4 19M2 8L4 18',light,1.4);
            stud(0,1,4.2,brass);
          });
          if(theme)band(x-6,938,58,13,a-.32);
          break;
        case 'brogue':{
          const panel=side?'M-26 933L-6 965L28 962L41 979L62 968Q77 980 68 992Q33 1004 18 980L-25 976Z':
            'M-24 945Q-23 994 0 965Q20 986 24 943L30 987Q22 1009 -1 1008Q-34 1007 -29 982Z';
          fill(panel,silk(-27,956,31,948,theme?h:cream),seam,1.8);
          line(panel,shade,2.8,1,[.6,4.4]);
          lace(x,929,4,9,12,side?4:0,coal);
          if(theme)flower(x-18,950,1.07);
          break;
        }
      }
    });
  }
}
export function dressFootwear(cut,item){
  if(!lasts[cut])return;
  const y=lasts[cut][0]-17;
  return {bounds:[181,y,292,1025-y],draw(c,color){
    leather(c,color||(cut==='point'?'#39314d':item.color),cut,!!item.regular);
  }};
}
