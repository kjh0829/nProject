// Needlework follows the rendered jacket plates in the studio's 350 × 800
// window. The caller clips to the dyed plate before any theme front is laid on.
const shadow='#23152e',pearl='#fff7df',brass='#ffda92';

function sportSleeves({fill,gleam},leather){
 // Turn the sleeve under the armhole, keeping both stripes and the varsity
 // badges clear. The ivory leather has a short, broken reflection.
 fill('M112 84Q108 108 88 137Q106 124 116 99ZM267 87Q271 111 284 137Q272 125 267 117Z',shadow,leather?.17:.22);
 if(leather){
  fill('M82 77Q91 52 111 44L98 61L99 55ZM271 41Q281 45 286 57L277 52Z',pearl,.76);
  fill('M89 97Q92 112 79 135L85 109ZM54 186Q69 177 87 165Q70 183 62 209L61 202L51 218Z',pearl,.61);
  fill('M59 181Q82 168 91 156L80 159L89 151Q80 158 71 163L80 162ZM277 147Q286 153 297 154Q283 154 277 151L287 165Z',shadow,.20);
  fill('M62 217Q73 200 83 195L74 207L79 207ZM291 179Q299 201 298 211L305 216Z',shadow,.14);
  gleam('M290 166L302 173L315 225L303 213Z',291,203,316,194,.62);
 }else{
  gleam('M83 85Q90 55 114 44Q111 63 102 74L105 62Q95 73 90 97Z',79,61,114,76,.39);
  fill('M78 150Q91 146 100 139L90 153L82 156L88 151ZM277 139Q282 150 292 152L279 151L286 160Z',shadow,.27);
  fill('M53 193Q62 175 85 165L72 176L78 174Q65 185 53 212ZM279 161L294 170L307 196Q290 173 279 161Z',pearl,.12);
  gleam('M48 220Q56 181 77 170L68 185L70 183Q56 203 48 220Z',45,189,74,199,.29);
 }
 // Small compression folds release into the elastic, above the cuff seam.
 fill('M42 218Q56 222 74 210L65 223L70 221L68 235Q59 225 42 218ZM288 212Q302 224 317 215Q309 224 297 223L301 229Z',shadow,leather?.18:.24);
 fill('M47 215L69 211Q58 219 47 215ZM294 210Q304 215 315 213Q301 219 294 210Z',pearl,leather?.58:.18);
}

function fleeceSleeves({fill}){
 // Knit already has the shoulder key and a shallow elbow break. Let the
 // thicker folds curl back into the underarm and bunch at the wrist.
 fill('M108 66Q108 103 85 142L99 133L95 145Q106 127 115 94ZM267 69Q264 116 285 136Q271 108 267 69Z',shadow,.20);
 fill('M62 132Q84 138 95 129L84 141ZM279 140Q286 133 295 130L299 140Q289 136 279 140Z',pearl,.12);
 fill('M58 173Q83 169 95 151L89 166Q79 168 68 184L74 172ZM275 152Q288 165 306 163L297 168L308 181Q289 166 281 166Z',shadow,.23);
 fill('M50 203Q60 179 82 174L70 184L75 182Q59 193 49 219ZM283 170Q299 178 308 201L298 192L301 201Z',pearl,.115);
 fill('M41 215Q57 220 77 204L66 219L75 216Q69 223 68 235Q58 225 42 221L59 222ZM287 209Q300 222 318 214L304 222L315 224Q301 224 295 230Z',shadow,.23);
 fill('M44 208L69 206Q54 215 44 208ZM43 224L62 229L55 231ZM291 208Q305 210 315 207L303 214Z',pearl,.14);
}

function woolSleeves({fill,gleam},blazer){
 // The tailored sleeve falls straight below the high cap. The blazer's
 // two recessed elbow tucks rake the opposite way to the uniform's.
 gleam('M83 99Q89 54 114 45Q98 63 94 89L91 83Z',77,63,112,78,.17);
 fill('M110 56Q109 86 86 138Q104 120 114 86ZM267 56Q273 98 287 128Q273 110 267 93Z',shadow,.22);
 if(blazer){
  fill('M62 140Q72 150 96 151L89 157L78 155L92 165L77 159L66 149L77 152ZM274 146L299 141L283 150L274 151L287 155L276 159Z',shadow,.31);
  fill('M64 147L81 157L66 153ZM61 177L78 165L89 169Q74 169 59 195ZM280 165Q293 166 302 156Q298 165 290 169Z',pearl,.085);
  fill('M82 169L92 167L78 203Q82 182 82 169ZM278 166L288 174L290 190Z',shadow,.23);
 }else{
  fill('M67 145L83 143L99 137L91 151L80 150L89 158L65 171L81 158L84 149ZM273 137Q284 146 297 147L286 150L298 162L280 157Z',shadow,.22);
  fill('M60 148L82 152L67 157ZM56 196Q58 175 86 163L73 176L77 174ZM282 162L296 166L309 197Z',pearl,.105);
 }
}

function sleeve(tools,cut){
 const {line}=tools;
 if(cut<2)sportSleeves(tools,cut===1);
 else if(cut===3)fleeceSleeves(tools);
 else woolSleeves(tools,cut===2);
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
 // The short body is caught at the side seams. Nylon bends sharply
 // below its yoke, while the varsity cloth sags into a wider waistband.
 if(varsity){
  fill('M123 127L148 104Q135 136 171 181L148 163L140 191Q138 151 123 127ZM259 130Q257 168 236 182L254 159Z',shadow,.17);
  fill('M141 125Q159 117 177 117Q150 126 148 142ZM144 221Q155 228 191 231Q152 232 144 221Z',pearl,.11);
  fill('M140 207Q157 220 204 226L173 225L186 232Q146 215 140 207ZM144 236Q174 233 196 241L172 239L163 241ZM239 235L266 222L252 235Z',shadow,.22);
 }else{
  fill('M147 111Q138 143 160 172L144 160L139 191L137 133ZM258 118Q251 161 240 181L256 165Z',shadow,.19);
  fill('M141 207Q164 221 202 225L169 224L178 228L148 216ZM246 227Q259 223 267 214L266 222Z',shadow,.24);
  fill('M146 126L170 114Q154 131 150 144ZM155 220L181 228L164 226ZM247 231L262 225L259 229Z',pearl,.13);
 }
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

function hoodie({c,line,fill,detail},theme,cords){
 // The pocket interrupts the pull of the fleece. Roll its upper lip
 // forward, then tuck the bottom under the gathered knit above the rib.
 c.save();
 if(theme){c.translate(206,0);c.scale(.934,1);c.translate(-206,0);}
 fill('M136 124Q146 120 162 109Q146 126 142 137ZM240 112Q242 141 216 150L245 145L229 166Q250 149 254 132Z',shadow,.14);
 fill('M154 164Q176 157 212 154Q175 161 166 168ZM170 179Q207 185 243 181Q212 190 179 186Z',pearl,.135);
 fill('M155 219Q203 225 253 220L262 228Q205 224 175 228ZM155 213Q167 195 169 183L179 190L166 191ZM244 192L253 210Q243 203 229 202L244 199Z',shadow,.20);
 if(detail){
  line('M156 218Q207 224 255 220 M170 177Q204 181 242 179',pearl,.5*detail,1,[2.7,2.3]);
  line('M167 181Q164 197 154 212M244 184Q246 199 257 213',shadow,.35*detail,1.2,[2.5,2.3]);
 }
 c.restore();
 if(cords)line('M166 37Q170 80 179 103M206 39Q210 66 216 87',shadow,.15,2);
}

function blazer({fill,line,gleam,detail}){
 // Keep the stepped notch and gold piping visible. The folded wool casts
 // a narrow shadow on the body that widens just below the notch.
 fill('M129 53L155 63L141 67L151 81L214 157L166 108L136 68L146 63L131 59ZM245 50L238 57L247 59L232 123L241 74L243 60L232 58Z',shadow,.42);
 gleam('M139 53L141 33L158 23L168 52L151 44L155 59Z',132,45,163,30,.23);
 gleam('M216 33L240 49L230 54L221 67Z',218,54,239,37,.21);
 // Broad shade across the intake of the dart, with the lifted edge on
 // the light side. Follow the points sewn into the tie_study.py shell.
 fill('M147 119Q157 158 166 194Q151 182 138 142L151 155ZM244 116Q244 170 250 196L257 168Z',shadow,.22);
 // A pulled button gathers just one side of the overlap. Leave its
 // buttonhole and the inset metal shank on the photographed plate.
 fill('M174 190Q189 190 213 196L193 196L201 200ZM182 245Q201 235 216 234L199 240L204 240Q182 248 168 262Z',shadow,.21);
 fill('M168 181L211 194Q185 189 175 190ZM173 244Q187 233 214 232L185 240Z',pearl,.078);
 fill('M156 216Q174 219 191 212Q163 227 149 260ZM243 218Q254 244 255 272Q260 247 255 220Z',shadow,.13);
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
 // Pressed panels hold a longer, almost vertical break. The skirt
 // opens from the pocket, clear of the central braid and corded hem.
 fill('M148 62Q153 149 168 197L178 199Q159 150 148 62ZM257 55Q253 151 247 198L256 177Z',shadow,.20);
 fill('M121 93Q134 112 155 117L137 119L149 141Q130 128 121 93ZM138 161Q145 180 164 195L148 191Z',shadow,.19);
 fill('M128 84L150 106L140 103ZM136 124Q143 137 159 145L147 143ZM146 179L167 199L153 194Z',pearl,.11);
 fill('M164 213L182 215Q181 249 158 277Q173 241 172 226ZM247 219Q256 250 258 283L262 281L257 219Z',shadow,.17);
 fill('M187 218Q181 257 168 280L183 271L179 271Q190 242 187 218Z',pearl,.11);
 line('M147 70Q153 122 158 161L168 197M253 76L254 156L249 200',shadow,.36,1.4);
 line('M149 70Q155 122 160 161L170 197',pearl,.2,1);
 fill('M163 202L169 211L194 210L189 215L169 214ZM247 215L262 214L259 219Z',shadow,.35);
}

export function finishMensJacket(tools,key,trim){
 const cut=Number(key.at(-1)),theme=key.startsWith('look-jacket-');
 sleeve(tools,cut);
 if(cut<2)sport(tools,cut===1,theme);
 else if(cut===2)blazer(tools);
 else if(cut===3)hoodie(tools,theme,!theme&&!trim);
 else if(cut===4)uniform(tools);
}
