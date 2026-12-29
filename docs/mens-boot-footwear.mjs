import {tint,light,ink,brass,silver} from './mens-pigment.mjs';
import {cream,tan,coal,porcelain,cobbler} from './mens-footcraft.mjs';

// [rim, half width at calf, ankle, toe, sole depth, material]
// The rim is also the clip line passed to the trouser and sock painters.
const boots={
  riding:[766,34,21,28,8,'#8d4936'],
  wellies:[808,35,26,32,15],
  trellis:[827,32,22,29,13],
  fold:[858,34,25,33,17],
  fur:[838,39,34,41,23,porcelain],
  diagonal:[798,31,24,32,18],
  hiker:[882,35,27,36,21,'#805438'],
  workboot:[900,31,25,34,18,'#a45339'],
  lace:[874,31,23,32,15],
  chelsea:[892,31,22,30,10],
  spat:[851,30,21,26,11],
  comet:[871,33,24,33,16]
};
function boot(c,color,item,cut,theme){
  const [rim,width,ankle,toe,depth,stock]=boots[cut];
  const h=color||stock||item.color;
  const {local,line,fill,oval,stud,medallion,silk,gradient,cord,lace,band,leaf,buckle,seam,lit,shade}=cobbler(c,h);
  const snow=cut==='fur',patent=cut==='wellies',hike=cut==='hiker',apple=cut==='workboot';
  const bevel=hike||apple||snow,heavy=depth>=15;
  const sole=snow?'#ddd8ed':bevel?'#e4c5a2':patent?'#334a49':coal;
  const trim=snow?'#9b7ac2':hike?'#ecb756':apple?'#faaf43':theme?brass:cream;
  const top=theme?rim-6:rim;
  const at=1018-depth,flat=hike||apple||cut==='fold';
  for(const side of [false,true]){
    const origin=side?386:225,shift=side?0:Math.round((904-rim)*.15);
    const x=side?18:0;
    const w=width+(theme&&heavy?2:0),edge=side?toe+37:toe,mid=(rim+923)/2;
    const collar='M'+(shift-w)+' '+top+'Q'+shift+' '+(top+10)+' '+(shift+w)+' '+top;
    const back='Q'+(shift-w)+' '+(mid-14)+' '+(shift-w)+' '+top;
    const vamp=side?
      'Q'+(ankle+9)+' 948 '+(edge-19)+' 959Q'+edge+' 964 '+edge+' '+(at-17)+'Q'+edge+' '+(at-8)+' 34 '+(at-10)+'C13 '+(at-10)+' 6 '+(at-33)+' -27 '+(at-21)+'L-26 947':
      'Q'+toe+' 972 '+toe+' '+(at-12)+(flat?'L'+(toe-2)+' '+(at-3)+'Q0 '+(at+6)+' '+(2-toe)+' '+(at-3):'C'+toe+' '+(at+7)+' '+(-toe)+' '+(at+7)+' '+(-toe)+' '+(at-12))+'Q'+(-toe)+' 971 '+(-ankle)+' 947';
    const shaft=collar+'Q'+(shift+w)+' '+(mid-4)+' '+ankle+' 914L'+(ankle+2)+' 924L'+(ankle-1)+' 931'+vamp+
      'L'+(-ankle-2)+' 933L'+(-ankle+1)+' 925L'+(-ankle-1)+' 918'+back+'Z';
    local(origin,0,0,()=>{
      // The outsole is one closed profile all the way through the heel.
      const base=side?'M-28 '+(at-26)+'Q4 '+(at-41)+' 31 '+(at-17)+'L'+(edge-9)+' '+(at-25)+'Q'+(edge+3)+' '+(at-23)+' '+(edge+2)+' 994Q'+(edge+1)+' 1010 25 1006'+
        (heavy?'L5 997L-29 1000Z':'Q10 986 -3 990L-4 1000L-28 998Z'):
        'M'+(-toe-2)+' 1005Q'+(-toe-1)+' '+(at-27)+' 0 '+(at-28)+'Q'+(toe+1)+' '+(at-26)+' '+(toe+2)+' 1006'+(flat?'L'+toe+' 1014Q-3 1021 '+(-toe)+' 1013':'C'+toe+' 1022 '+(-toe)+' 1023 '+(-toe-2)+' 1006')+'Z';
      fill(base,silk(-toe,998,edge,997,sole),ink,1.95);
      c.save();c.clip(new Path2D(base));
      line(side?'M-31 992L0 988L28 1001Q53 1007 78 993':flat?'M-40 1005Q-1 1017 44 1005':'M-44 994Q0 1032 44 994',theme?brass:tint(sole,.63),1.7);
      if(heavy)for(let px=-toe+4;px<edge;px+=snow?13:10)line('M'+px+' '+(side?(px<16?993:999):1009)+'l1 10',ink,3.3,.8);
      c.restore();
      fill(shaft,silk(shift-w,top,w,top+shift*.38,h,patent?.51:.31),seam,2.1);
      c.save();c.clip(new Path2D(shaft));
      // Shape the calf, compressed ankle leather and reflected light on the toe.
      fill('M'+(shift+w-11)+' '+top+'Q'+(shift+13)+' '+mid+' 12 912L19 926L8 930L18 943L47 927L60 '+top+'Z',shade,null,1,.48);
      fill('M'+(shift-13)+' '+(top+6)+'L'+(shift-3)+' '+(top+6)+'L-4 908L4 918L-9 915Z',light,null,1,patent?.43:.18);
      line('M'+(shift-w+6)+' '+(top+5)+'Q'+(shift-25)+' '+mid+' '+(4-ankle)+' 912',shade,1.7);
      line('M'+(shift-w+8)+' '+(top+5)+'Q'+(shift-23)+' '+mid+' '+(6-ankle)+' 913',lit,1.2,.91);
      fill('M-28 915L-11 919L8 913L26 929L4 920L-16 924L-7 929L-29 935Z M-18 935L-6 931L17 936L-1 935Z','#2c183b62');
      line('M-16 923L-6 925L6 920M1 933L13 934',lit,1.6);
      line(side?'M-24 932Q-7 937 5 923':'M-28 937Q0 928 17 941',seam,1.15,.76,[2,1.8]);
      const shoe=side?'M-31 948Q-8 954 0 936Q14 916 35 937L77 961V1015H-33Z':'M-36 965L-21 959Q-17 926 1 931Q20 928 21 958L41 969V1014H-36Z';
      fill(shoe,silk(side?5:-23,938,side?54:25,side?979:935,h,.45),shade);
      line(side?'M-26 952Q-3 961 6 936L20 936':'M-19 968Q-14 935 3 935Q13 935 17 954',lit,1.35);
      if(bevel&&!snow){
        const guard=side?'M27 995Q39 954 68 960L78 995Z':'M-39 987Q-28 958 1 962Q31 960 39 989V1012H-44Z';
        fill(guard,silk(-24,969,54,965,apple?'#efc9a2':coal,.31),seam,2);
        line(guard,cream,1.3,.76,[2,2]);
      }
      fill(side?'M29 978Q31 966 61 974L49 976L43 981Z':'M-22 986Q-18 970 9 975L-5 978L-13 986Z',light,null,1,.7);
      line(side?'M-25 966L-21 976M31 968L38 966':'M-11 960L-7 945M8 979L15 981',light,1.95,.52);
      const toeEdge=side?'M-31 '+(at-24)+'Q0 '+(at-35)+' 25 '+(at-16)+'T'+(edge+2)+' '+(at-20):
        'M'+(-toe-3)+' '+(at-12)+'Q0 '+(at+1)+' '+(toe+3)+' '+(at-12);
      line(toeEdge,lit,1.28,.75,[2,1.5]);
      c.restore();
      line(collar,seam,3.2);line(collar,lit,1.4);
      const sign=side?1:-1;
      // Bands follow the slant of the lower leg, not the canvas axis.
      const centre=y=>side?0:Math.max(0,904-y)*.15;
      const cuff=(y,height,hue=h,wide=0)=>{
        const u=centre(y),size=w+wide;
        local(u,y,0,()=>{
          const p='M'+(-size)+' 0Q0 9 '+size+' 0L'+(size+1)+' '+height+'Q0 '+(height+9)+' '+(-size-1)+' '+height+'Z';
          fill(p,silk(-size,0,size,-1,hue,.35),seam,1.9);
          line('M'+(2-size)+' 2Q0 11 '+(size-2)+' 2',light,1.38,.77);
          line('M'+(2-size)+' '+(height-3)+'Q0 '+(height+6)+' '+(size-2)+' '+(height-3),shade,1.35);
        });
      };
      switch(cut){
        case 'riding':
          cuff(top,37,h,1);
          for(const y of [top+29,top+57]){
            band(centre(y)+sign*22,y,33,12,-sign*.09);
            buckle(centre(y)+sign*29,y,sign*.04,.97);
          }
          if(theme){
            const q=shift+sign*27;
            cord('M'+q+' '+(top+51)+'q'+(sign*32)+' 37 0 61',brass,3);
            oval(q,top+106,15,15,cream,ink,4);
            oval(q,top+106,14,14,cream,brass,3);
            line('M'+q+' '+(top+96)+'v10l6 4',seam,2.2);
            stud(q,top+106,2.4,brass);
          }
          break;
        case 'wellies':
          cuff(top,19,cream,2);
          cuff(top+20,9,h,1);
          fill('M-26 915Q-3 924 28 913L29 931Q0 941 -29 932Z',silk(-28,924,29,925,coal),seam);
          line('M-23 922Q0 934 27 920',cream,2.4);
          line(side?'M10 960Q22 944 43 958':'M-31 978Q0 952 31 978',shade,5);
          if(theme)for(const k of [-1,1])leaf(shift+sign*24,top+22,sign*.58+k*.56,k<0?cream:h);
          break;
        case 'trellis':{
          const axle=side?4:0;
          fill('M'+(axle+shift-15)+' '+(top+4)+'L'+(axle+shift+14)+' '+(top+4)+'L'+(axle+15)+' 914L'+(axle-10)+' 915Z',shade);
          lace(axle+shift,top+9,6,(904-top)/5.5,21,-shift/5,trim,4.3);
          lace(axle,917,4,13,13,side?3:0,trim,3.8);
          if(theme){
            for(const j of [0,1,2])leaf(centre(top+22+j*27)+sign*19,top+23+j*27,sign*(j%2?.2:.86),h);
          }
          break;
        }
        case 'fold':
          cuff(top,16,tan);
          local(shift,top,0,()=>{
            const p='M-36 -2Q-7 5 36 -4L43 29L20 20L7 40L-41 29Z';
            fill(p,silk(-36,0,41,1,h,.42),seam,2.3);
            line('M-34 26L6 36L20 16L38 23',cream,1.5,.96,[3,2]);
            stud(8,29,4,brass);
          },sign);
          band(0,926,55,16,.19*sign,tan);buckle(sign*17,929,.2*sign,.81);
          if(theme){leaf(sign*30,top+25,sign*.72,cream);leaf(sign*31,top+25,sign*1.2,h)}
          break;
        case 'fur':{
          // A scalloped silhouette and a second, softer row of loose tufts.
          // Offset each row around the calf so it does not read as armour.
          for(let row=4;row>=0;row--){
            const y=top+row*29,sideToe=side&&row===4;
            const span=(row===0?46:40)+(theme?3:0)+(sideToe?6:0);
            local(centre(y)+(sideToe?24:0),y+10,0,()=>{
              const puff='M-42 6Q-52 -1 -43 -9Q-45 -17 -34 -15Q-29 -24 -19 -16Q-12 -22 -6 -16Q4 -22 13 -15Q23 -21 30 -15Q46 -18 44 -6Q54 2 43 10Q39 22 26 16Q21 24 10 17Q2 24 -8 18Q-13 23 -21 16Q-36 21 -36 11Q-44 12 -42 6Z';
              fill(puff,gradient(-1,-16,1,21,light,h,h,tint(h,-.28)),tint(h,-.56),1.35);
              for(let k=-3;k<4;k++){
                const v=Math.sin((k+row)*4)*6;
                local(k*12+v*.42,v,.24*Math.cos(k),()=>{
                  fill('M-7 1Q-10 -7 -3 -6Q1 -12 6 -5L8 -8Q10 0 4 3Q-2 13 -7 1Z',
                    gradient(0,-7,1,8,light,tint(h,.28),tint(h,-.16)),null,1,.78);
                  line('M-6 1Q-6 4 -1 5',tint(h,-.42),1.1,.42);
                });
              }
            },span/47,row===0?1.12:1);
          }
          for(let j=0;j<3;j++){
            const u=centre(top+30+j*30)+(side?9+j*5:0),y=top+33+j*30;
            cord('M'+(u-26)+' '+y+'q39 13 53 34M'+(u+24)+' '+y+'q-46 22 -50 32',trim,4.2);
          }
          local(shift+sign*12,top+31,0,()=>{
            cord('M0 0C-50 23 -18 44 0 1C38 44 49 9 0 0L-13 47M1 1L14 43',trim,4);
            stud(0,0,4,brass);
            if(theme)for(const k of [-1,1])oval(k*14,46,10,11,silk(-10,42,15,46,h,.6),shade);
          });
          break;
        }
        case 'diagonal':{
          const z='M'+(shift+sign*31)+' '+(top-19)+'L'+(shift-sign*33)+' '+(top+13)+'L'+(sign*19)+' 920L'+(sign*31)+' '+(top+33)+'Z';
          fill(z,silk(shift-36,top,34,top+35,h,.58),seam,2.2);
          const zip='M'+(shift-sign*26)+' '+(top+12)+'L'+(sign*19)+' 921';
          line(zip,ink,8);line(zip,silver,5,1,[1,2.5]);
          buckle(shift-sign*20,top+26,-sign*.55,.87,silver);
          fill(side?'M-27 940L14 976L42 961L23 984L-27 969Z':'M-30 957L0 972L28 946L10 975L-30 983Z',lit,shade);
          if(theme){
            fill('M'+(shift+sign*25)+' '+top+'l'+(sign*19)+' -44 '+(-sign*2)+' 65 '+(-sign*21)+' 16Z',gradient(0,top-50,0,top+27,light,h,shade),silver);
            stud(shift+sign*31,top+10,5,silver);
          }
          break;
        }
        case 'hiker':
        case 'workboot':
        case 'lace':{
          if(hike){
            cuff(top,22,coal,1);
            fill(side?'M-33 931L5 952L26 947L9 972L-28 965Z':'M-31 922L-10 944L3 952L-21 966Z',silk(-32,932,16,920,color||item.color),seam);
          }else if(apple)cuff(top,11,h,1);
          const d=side?3:0;
          local(d,top,0,()=>{
            fill('M-16 17L-15 -3Q0 -15 15 -3L19 29Z',silk(-17,0,17,0,h),seam);
          });
          lace(d,top+9,apple?5:6,(953-top)/(apple?4:5),apple?15:14,side?1.7:0,trim,apple?4:3.6);
          if(apple||hike){
            local(d,top+11,0,()=>{
              cord('M0 1C-39 16 -22 29 0 1C31 29 36 -4 0 1L-16 37M2 2L22 28',trim,3.5);
            });
          }
          if(theme){
            band(-5,928,63,16,side?-.31:.22,hike?coal:tan);
            buckle(-26,side?935:924,.13,.86);
          }
          break;
        }
        case 'chelsea':
          for(const k of side?[-1]:[-1,1])local(k*(side?3:21),top+3,0,()=>{
            fill('M-10 0H9L7 52Q-8 65 -10 0Z',coal,ink);
            for(let j=-5;j<=6;j+=4)line('M'+j+' 4l1 40',lit,1.12,.67);
          });
          cord('M-15 '+(top+2)+'q-9 -32 4 -24l5 18',h,7);
          break;
        case 'spat':{
          const lapel='M-32 '+top+'Q0 '+(top+16)+' 32 '+top+'L21 912Q19 934 38 955L-2 968L-30 940L-20 916Z';
          fill(lapel,silk(-30,918,31,917,theme?h:cream,.41),seam,1.82);
          line('M-23 '+(top+1)+'Q12 909 -5 966',shade,2);
          for(let j=0;j<5;j++)stud(-13+Math.sin(j*.56)*13,top+13+j*18,4.5,brass);
          if(theme){cuff(top,16,coal,2);medallion(shift-22,top+17,13,brass)}
          break;
        }
        case 'comet':
          cuff(top,12,h);
          fill(side?'M-35 881L19 927L-1 924L51 970L-26 934L-8 935Z':'M-28 896L21 916L-6 929L31 956L-29 932L-6 918Z',cream,seam);
          band(0,903,56,14,.3);band(x,947,52,13,-.27);
          medallion(side?-16:-21,918,11,silver);
          if(theme)for(const j of [0,1]){
            const y=top+31+j*21;
            fill('M-18 '+y+'l-34 -32 12 28 -11 -1 30 20Z',silk(-51,y,-20,y,h,.5),silver,1.8);
          }
          break;
      }
    });
  }
}
export function bootFootwear(cut,item){
  const shape=boots[cut];
  if(!shape)return;
  const rim=shape[0],paddedTop=rim-(cut==='diagonal'?58:cut==='wellies'||cut==='comet'?42:32);
  return {bounds:[159,paddedTop,317,1027-paddedTop],rim:[rim,225+Math.round((904-rim)*.15),386],
    draw(c,color){boot(c,color,item,cut,!!item.regular)}};
}
