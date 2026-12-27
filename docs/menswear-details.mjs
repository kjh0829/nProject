// Needlework follows the rendered jacket plates in the studio's 350 × 800
// window. The caller clips to the dyed plate before any theme front is laid on.
const shadow='#23152e',pearl='#fff7df',brass='#ffda92';

function sleeve({fill,gleam,line},cut){
 // The near arm rolls towards the light. Leather catches a tight double
 // reflection while the wool of the two dress jackets keeps a soft break.
 if(cut===1){
  fill('M77 55Q95 35 114 36Q106 58 97 66L100 48Z M273 49Q283 43 293 68L284 59Z',pearl,.54);
  gleam('M51 220Q55 184 81 163L69 199L63 202L63 214Z',51,188,80,201,.79);
  gleam('M284 172L301 184L315 229L302 213Z',292,215,316,205,.49);
  line('M89 67L77 94M61 195L57 210M300 194L305 212',pearl,.87,1.6);
  fill('M57 217L87 179L79 204L69 206L74 208ZM299 133L303 161L296 150Z',shadow,.15);
 }else{
  const formal=cut===2||cut===4;
  gleam('M86 90Q95 53 116 45L108 76L94 105Z',85,64,122,78,formal?.14:.29);
  fill('M65 173L89 163L75 175L84 171L56 214Z M280 166L297 176L309 213L291 184Z',pearl,formal?.064:.104);
  fill('M65 143L93 146L85 150Z M263 141L288 146L270 147Z',shadow,.16);
 }
 if(cut!==2){
  line('M39 231L70 240M300 239L328 230',shadow,.32,1.3);
  line('M40 233L70 242M301 241L328 232',pearl,.24,1.1);
 }
}

function sport({c,line,fill,detail,gleam},varsity,theme){
 // Pocket lips sit on the existing slit, with a short bar tack at each end.
 // Theme darts in menswear.py pull the slits 1–2 px toward the placket.
 if(theme){
  c.save();c.translate(206,0);c.scale(varsity?.95:.96,1);c.translate(-206,0);
 }
 fill('M168 215L184 188L187 190L172 218ZM244 194L248 191L264 219L261 221Z',shadow,.33);
 line('M169 214L185 189M247 191L263 219',pearl,.38,1.2);
 line('M183 189L190 193M168 214L174 218M241 194L246 191M258 222L263 219',shadow,.62,1.5);
 if(theme)c.restore();
 fill('M154 99L191 98L189 105L156 105Z',shadow,.26);
 line('M156 97L189 97M158 104L187 104',pearl,.37,1.2);
 fill('M145 107Q140 140 164 177L147 163L139 195ZM258 118Q251 161 240 181L256 165Z',shadow,.13);
 c.save();
 // Butt caps keep adjacent zipper teeth and elastic ribs separate.
 c.lineCap='butt';
 if(varsity){
  // Knitted, raised snap placket and ribbed band.
  fill('M201 52L214 90L227 245L237 246L224 123L219 88Z',shadow,.22);
  line('M201 57L210 90L224 244',pearl,.3,1.1);
  if(detail){
   line('M146 247L266 254',shadow,.34*detail,5,[1.3,3.8]);
   line('M148 247L268 254',pearl,.27*detail,5,[1.1,4]);
  }
 }else{
  // Zipper teeth and a reflected edge along the diagonal chest yoke.
  line('M130 111Q189 116 251 100',pearl,.23,1.3);
  if(detail){
   line('M201 52L213.8 90L219.5 132L229.7 244',pearl,.77*detail,2.7,[1.35,2.15]);
   line('M145 30Q132 69 127 98M223 31L238 46L248 73',pearl,.44*detail,1,[3,2]);
  }
  gleam('M139 39Q156 29 160 30L183 68L146 60Z',134,36,166,73,.2);
 }
 c.restore();
}

function hoodie({line,fill,detail},theme){
 // Reinforce the three edges of the patch pocket. The two slanted openings
 // in the original fleece stay clear of the return stitches.
 fill('M157 226L259 231L255 235L170 232Z M247 178L264 229L259 228Z',shadow,.32);
 line('M167 176L243 178M160 223L256 228',pearl,.22,1.4);
 if(detail)line(theme?'M163 221L171 178L240 180L242 187M253 220L254 224':'M160 221L166 178L242 180L244 187M254 220L255 224',pearl,.51*detail,1.1,[3,2.6]);
 line('M173 31L182 79L190 108M210 34L219 77L224 89',shadow,.22,2.3);
 line('M167 214L173 218M184 188L190 192',pearl,.47,1.7);
}

function blazer({fill,line,gleam,detail}){
 // Keep the stepped notch and gold piping visible. The folded wool casts
 // a narrow shadow on the body that widens just below the notch.
 fill('M129 53L155 63L141 67L151 81L214 157L166 108L136 68L146 63L131 59ZM245 50L238 57L247 59L232 123L241 74L243 60L232 58Z',shadow,.42);
 gleam('M139 53L141 33L158 23L168 52L151 44L155 59Z',132,45,163,30,.23);
 gleam('M216 33L240 49L230 54L221 67Z',218,54,239,37,.21);
 // Broad shade across the intake of the dart, with the lifted edge on
 // the light side. Follow the points sewn into the tie_study.py shell.
 fill('M148 120Q156 156 166 194Q156 188 151 174ZM244 116Q244 170 250 196L254 173Z',shadow,.17);
 line('M151 123L166 168L169 191M242 129L242 169L247 195',pearl,.15,1.4);
 fill('M157 212L190 210L184 217L160 216ZM241 212L261 217L255 221Z',shadow,.41);
 line('M155 204L188 202M239 204L258 209',pearl,.41,1.4);
 line('M155 205L158 211L182 213L189 209M240 206L241 212L256 217L259 216',shadow,.48,1.2);
 if(detail){
  line('M146 70Q155 86 183 111L211 146M238 63L230 111L220 145',pearl,.29*detail,.95,[2,2]);
  line('M211 162L216 162M215 198L221 198M219 232L224 232',shadow,.7*detail,1.9);
  line('M211 163L216 163M215 199L221 199M219 233L224 233',pearl,.44*detail,.9);
 }
}

function uniform({line,fill,detail}){
 // Recess the five curved braids into wool. The existing brass studs
 // stay visible, including on light dyes.
 const braid='M177 75Q208 80 230 70M182 100Q216 105 235 95M185 124Q219 131 238 121M187 149Q221 156 240 147M189 173Q221 181 242 173';
 line(braid,shadow,.37,2.2);
 if(detail)line(braid,brass,.62*detail,1,[1.4,3]);
 fill('M148 62Q153 149 168 197L178 199Q159 150 148 62ZM257 55Q253 151 247 198L256 177Z',shadow,.16);
 line('M147 70Q153 122 158 161L168 197M253 76L254 156L249 200',shadow,.36,1.4);
 line('M149 70Q155 122 160 161L170 197',pearl,.2,1);
 fill('M163 202L169 211L194 210L189 215L169 214ZM247 215L262 214L259 219Z',shadow,.35);
}

export function finishMensJacket(tools,key){
 const cut=Number(key.at(-1)),theme=key.startsWith('look-jacket-');
 sleeve(tools,cut);
 if(cut<2)sport(tools,cut===1,theme);
 else if(cut===2)blazer(tools);
 else if(cut===3)hoodie(tools,theme);
 else if(cut===4)uniform(tools);
}
