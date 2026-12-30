{
// Geometry. Every shape is a function f(x,y,z): negative inside, positive outside. z=0 is the print bed.
const H=Math.hypot,mn=Math.min,mx=Math.max,ab=Math.abs,rad=d=>d*Math.PI/180,tan=d=>Math.tan(rad(d)),cos=d=>Math.cos(rad(d));
const bx=(x,y,z,a,b,c,d,e,f)=>mx(a-x,x-b,c-y,y-d,e-z,z-f);
const cut=(a,b)=>mx(a,-b);
const both=a=>`${a}° from vertical, a ${90-a}° slope`;
const SRC={
 bambuSup:['Bambu Lab wiki: support threshold angle','https://wiki.bambulab.com/en/software/bambu-studio/support'],
 bambuBr:['Bambu Lab wiki: bridge settings','https://wiki.bambulab.com/en/software/bambu-studio/parameter/bridge'],
 x1c:['Fab Academy Singapore: X1C and MK4 tests','https://fabacademy.org/2025/labs/singapore/group.assignments/wk05_group.html'],
 a1:['Fab Academy Chaihuo: Bambu A1 mini tests','https://fabacademy.org/2025/labs/chaihuo/docs/week5/chaihuo/week05_group_assignment_3d_printer_test_en/'],
 ult:['UltiMaker: design for FFF','https://ultimaker.com/learn/design-for-fff-3d-printing-maximize-your-success/'],
 hidden:['Bambu forum: The hidden angle','https://forum.bambulab.com/t/behindtheprint-06-the-hidden-angle/263079'],
 star:['StarFish Medical: chamfer into fillet','https://starfishmedical.com/?p=11797'],
 prusa:['Prusa: modeling with printing in mind','https://help.prusa3d.com/en/article/modeling-with-3d-printing-in-mind_164135/'],
 bore:['Hackaday: bores without support','https://hackaday.com/2023/05/28/3d-printing-bores-without-support'],
 float:['Hackaday: floating holes','https://hackaday.com/2020/05/17/look-ma-no-support-for-my-floating-holes'],
 remove:['Hackaday: designing to remove supports','https://hackaday.com/2022/12/05/designing-to-remove-supports'],
 orcaBr:['OrcaSlicer wiki: bridging','https://www.orcaslicer.com/wiki/print_settings/quality/quality_settings_bridging'],
 orcaOv:['OrcaSlicer wiki: overhangs','https://www.orcaslicer.com/wiki/print_settings/quality/quality_settings_overhangs'],
 grid:['Gridfinity Rebuilt: spec profile constants','https://github.com/kennetek/gridfinity-rebuilt-openscad/blob/main/src/core/standard.scad'],
 pip:['Sovol: print-in-place clearances','https://www.sovol3d.com/blogs/news/print-in-place-3d-printing-how-to-design-hinges-joints-and-moving-parts-that-actually-work'],
 jlc:['JLC3DP: why print-in-place hinges fuse','https://jlc3dp.com/blog/print-in-place-hinge'],
 snap:['Hubs: snap-fit joints','https://hubs.com/knowledge-base/how-design-snap-fit-joints-3d-printing'],
 live:['Hubs: living hinges','https://www.hubs.com/knowledge-base/how-design-living-hinges-3d-printing/'],
 own:['GrabCAD: design your own supports','https://grabcad.com/tutorials/how-to-design-your-own-support-structures-for-fdm-printing'],
 dream:['Dreaming3D: supports in CAD','https://dreaming3d.net/blogs/news/stop-fighting-your-slicer-design-your-own-supports-in-cad'],
 dove:['Bambu forum: sliding dovetail advice','https://forum.bambulab.com/t/advice-for-sliding-dovetail-joints/215922'],
 mit:['MIT HTMAA 2023: clearance test','https://fab.cba.mit.edu/classes/863.23/EECS/people/Group/week3/']
};
const CATS=[['turn','Turn it or split it'],['shape','Reshape the face'],['bridge','Bridge it'],['move','Moving parts'],['aid','Build in the help']];
// params: [key,label,min,max,step,default,unit]
const gapCheck=c=>c<.2?['bad',`A ${c} mm gap fused solid in the X1C clearance test.`]:c<.25?['warn',`A ${c} mm gap turned stiffly in the X1C clearance test.`]:c<=.3?['ok',`${c} mm is in the range that moved freely in the X1C clearance test (0.25 was best).`]:['ok',`${c} mm moves freely but will feel loose.`];
const LIB=[
{id:'orient',th:2,cat:'turn',name:'Turn the part',goals:['ledge','strength'],vs:['Arm on top','Upside down','On its side'],
 say:'Most supports disappear by choosing a different face for the bed. Try this before changing the design.',
 rules:['Look for the orientation where nothing starts in mid-air, then check strength.','Layers pull apart most easily, so put the main load along the layers. On its side is the strong choice for this bracket.','Turning the part also turns its holes. Holes that end up lying on their side may want a teardrop top.'],
 ps:[['L','Arm length',10,30,1,22,'mm']],cam:[-55,-16],src:['ult','remove'],
 fus:p=>[['ARM_L',p.L,'mm','Arm length']],
 build(p,v){const L=p.L,Z=L+4,F=(a,b,c)=>mx(mn(bx(a,b,c,0,4,0,Z,0,12),bx(a,b,c,0,L,Z-4,Z,0,12)),-mx(H(a-L*.65,c-6)-1.7,Z-5-b),-mx(H(b-Z*.4,c-6)-1.7,a-5));
  return v==2?{b:[0,L,0,Z,12],f:[(x,y,z)=>F(x,y,z)]}:{b:[0,L,0,12,Z],f:[v?(x,y,z)=>F(x,Z-z,y):(x,y,z)=>F(x,z,y)]}}},
{id:'cavity',th:2,cat:'turn',name:'Split a hollow part',goals:['hollow','recess'],vs:['Closed box, flat ceiling','45° roof inside','Two open halves'],
 say:'A closed hollow needs a ceiling. Give it a sloped roof, or cut the part where the overhang starts and print both halves open side up.',
 rules:['Splitting at the widest point turns one hard print into two easy ones.','A 45° roof keeps it one piece but costs height: half the cavity width.','Split halves need a way back together: a hinge, a sliding key, pins or glue.'],
 ps:[['S','Cavity width',10,34,1,20,'mm']],cam:[-56,-22],cut:.5,src:['remove','ult'],
 fus:p=>[['CAV_W',p.S,'mm','Cavity width'],['ROOF_A',45,'deg','Roof slope'],['ROOF_H',p.S/2,'mm','Height the roof adds']],
 build(p,v){const S=p.S/2,O=S+2;if(v==2){const t=s=>(x,y,z)=>cut(bx(x-s*(O+1),y,z,-O,O,-O,O,0,8),bx(x-s*(O+1),y,z,-S,S,-S,S,2,20));
   return{b:[-2*O-1,2*O+1,-O,O,8],f:[t(-1),t(1)],mv:['Close the halves',180,(g,m)=>pivot(g[1],0,8,m)],cut:0,cam:[-50,26]}}
  const T=v?8+S+2:16;return{b:[-O,O,-O,O,T],f:[v?(x,y,z)=>cut(bx(x,y,z,-O,O,-O,O,0,T),mx((mx(ab(x),ab(y))-S+mx(0,z-8))*(z>8?.707:1),2-z)):(x,y,z)=>cut(bx(x,y,z,-O,O,-O,O,0,T),bx(x,y,z,-S,S,-S,S,2,14))]}}},
{id:'pins',cat:'turn',name:'Separate pins',goals:['stacking','joint'],vs:['Pins on both faces','Pins pressed in after'],
 say:'A part with features on both faces has no flat side to print on. Keep one face flat and add its features as small separate parts.',
 rules:['The holes are blind, so nothing opens through the part.','Each hole ceiling is a short bridge the width of the hole. Keep it under your bridge limit.','Chamfer both ends of the pin 0.5 mm so it starts easily and first-layer flare does not jam it.'],
 ps:[['D','Pin diameter',4,12,.5,7,'mm'],['c','Gap per side',.05,.3,.05,.1,'mm']],cam:[-50,-20],src:['remove','mit'],
 fus:p=>[['PIN_D',p.D,'mm','Pin diameter'],['PIN_GAP',p.c,'mm','Gap per side'],['HOLE_D','PIN_D + 2 * PIN_GAP','mm','Blind hole']],
 chk:p=>p.c<=.1?['ok',`${p.c} mm per side is a press fit. Expect to tune it on a test piece.`]:['ok',`${p.c} mm per side is a push fit that may want glue.`],
 build(p,v){const r=p.D/2,W=r+13,P=[-9,9];if(!v)return{b:[-W,W,-r-4,r+4,15],f:[(x,y,z)=>mn(bx(x,y,z,-W,W,-r-4,r+4,5,10),...P.map(q=>mx(H(x-q*(W/18),y)-r,-z,z-15)))]};
  const q=W*.5,y1=-r*2-9,pin=s=>(x,y,z)=>mx(H(x-s*q,y-y1)-r+mx(0,.5-z,z-8.5),-z,z-9);
  return{b:[-W,W,y1-r-1,r+4,9],f:[(x,y,z)=>cut(bx(x,y,z,-W,W,-r-4,r+4,0,8),mn(H(x-q,y)-r-p.c,H(x+q,y)-r-p.c)>z-4.5?mn(H(x-q,y)-r-p.c,H(x+q,y)-r-p.c):z-4.5),pin(-1),pin(1)],
   mv:['Press the pins in',100,(g,m)=>{for(const i of[1,2]){const t=m/100;g[i].position.set(0,-y1*mn(1,t*2),t<.5?-14*mn(1,t*2):-14+9.4*(t*2-1))}}]}}},
{id:'dovetail',cat:'turn',name:'Sliding dovetail key',goals:['stacking','joint','recess'],vs:['Dovetail slot, flat ceiling','Slot closed by chamfers'],
 say:'A slot on the bed face that widens as it goes up prints cleanly. Only its ceiling needs thought. A separate key slides in and locks two flat parts.',
 rules:['The slot sides lean away from the opening, so the slotted part itself has no overhang there.','A flat ceiling bridges the full slot width. Closing it with 45° chamfers leaves a 3 mm bridge, but the slot gets deeper.','The side angle matters on the key: its upper half leans outward by exactly that angle.','Leave 0.2 to 0.3 mm per side, or add about 1° of taper so it pinches at the end.'],
 ps:[['W','Slot width',6,18,.5,11,'mm'],['a','Side angle from vertical',20,60,1,45,'°'],['c','Gap per side',.1,.4,.05,.2,'mm']],cam:[-62,-14],src:['dove','x1c','hidden'],
 fus:p=>[['DT_W',p.W,'mm','Slot width at its widest'],['DT_NECK',p.W/2,'mm','Opening at the bed'],['DT_A',p.a,'deg','Side angle from vertical'],['DT_GAP',p.c,'mm','Gap per side'],['DT_TOP',3,'mm','Flat left to bridge']],
 chk:p=>p.c<.2?['warn',`${p.c} mm per side is likely to bind over a long slide. Start at 0.2.`]:['ok',`${p.c} mm per side is a reasonable start for a slide fit.`],
 build(p,v){const W=p.W/2,n=W/2,z1=(W-n)/tan(p.a),D=v?z1+.4+mx(0,W-1.5):z1+.4,B=W+4,X=B+W+3,C=cos(p.a),s=z=>z<z1?(n+z*tan(p.a)):z<z1+.4||!v?W:W-(z-z1-.4),
  sl=(x,z)=>mx((ab(x)-s(z))*C,z-D),K=D-p.c;
  return{b:[-B,X+W,0,20,mx(D+3,2*K)],f:[(x,y,z)=>cut(bx(x,y,z,-B,B,0,20,0,D+3),sl(x,z)),(x,y,z)=>mx(sl(x-X,ab(z-K))+p.c,.5-y,y-19.5,-z,z-2*K)],
   mv:['Slide the key in',100,(g,m)=>{const t=mn(1,m/50),u=mx(0,m/50-1);g[1].position.set(-X*t,-24*t+24*u,-K*t)}]}}},
{id:'ledge',cat:'shape',name:'Chamfer under a ledge',goals:['ledge','boss'],vs:['Square ledge','Chamfered ledge'],
 say:'The basic rule. Each layer can step out only a little past the one below, so a ledge needs a slope under it.',
 rules:['45° is the safe design rule. Every number on this page is measured from vertical unless it says slope.','An X1C test piece still looked decent down to a 20° slope, but design to 45° and keep the rest as margin.','Bambu Studio adds support below a 30° slope by default, so a 45° chamfer never triggers it.','Thinner layers take smaller steps, so steep faces come out better.'],
 ps:[['P','Ledge depth',2,16,.5,10,'mm'],['a','Chamfer angle from vertical',20,75,1,45,'°']],cam:[-60,-14],src:['ult','bambuSup','x1c','a1'],
 fus:p=>[['LEDGE_D',p.P,'mm','Ledge depth'],['OH_ANGLE',p.a,'deg','From vertical'],['CHAMF_H','LEDGE_D / tan(OH_ANGLE)','mm','Height of the chamfer']],
 build(p,v){const x1=6+p.P,T=26,z0=22-p.P/tan(p.a),C=cos(p.a);return{b:[0,x1,0,14,T],f:[(x,y,z)=>{const d=mn(bx(x,y,z,0,6,0,14,0,T),bx(x,y,z,5,x1,0,14,22,T));return v?mn(d,mx(5-x,x-x1,-y,y-14,-z,z-22.1,(x-6-(z-z0)*tan(p.a))*C)):d}]}}},
{id:'edge',th:2,cat:'shape',name:'Rounded bed edge',goals:['ledge','edge'],vs:['Fillet to the bed','45° chamfer','Chamfer into fillet'],
 say:'A fillet on the bottom edge starts almost flat, so its first layers hang in the air. A chamfer, or a chamfer that turns into the fillet, keeps the soft look.',
 rules:['The chamfer-into-fillet starts 0.59 × R in from the edge and meets the curve at 45°. It reads as a full round.','A small 0.5 mm chamfer on every bed edge also hides first-layer flare.','Edges that face up can be any round you like.'],
 ps:[['R','Radius',1,8,.5,5,'mm']],cam:[-40,-12],src:['star','prusa'],
 fus:p=>[['EDGE_R',p.R,'mm','Visible radius'],['EDGE_CH','0.5858 * EDGE_R','mm','Setback of the 45° chamfer at the bed'],['EDGE_Z','0.2929 * EDGE_R','mm','Height where chamfer meets fillet']],
 build(p,v){const R=p.R,q=.5858*R;return{b:[-13,13,0,14,12],f:[(x,y,z)=>{const b=bx(x,y,z,-13,13,0,14,0,12),u=ab(x)-13+R,w=R-z,pl=(ab(x)-13+q-z)*.707,fi=u>0&&w>0?mx(b,H(u,w)-R):b;return v==0?fi:v==1?mx(b,pl):z<.2929*R?mx(b,pl):fi}]}}},
{id:'corner',cat:'shape',name:'Corners lean further',goals:['ledge','edge','stacking'],vs:['Sharp corner','Round, then race-track chamfer'],
 say:'Where two sloped faces meet at a sharp corner, the corner itself leans further than either face. A safe chamfer can fail only at its corners.',
 rules:['At a square corner a 45° face becomes about 55°, and 40° becomes 50°.','Round the vertical corner first and run one chamfer around the whole loop. The lean then stays the same all the way round.','If the corner must stay sharp, draw the faces at 35° to keep the corner under 45°.'],
 ps:[['a','Face angle from vertical',20,60,1,45,'°'],['r','Corner radius',.5,5,.5,3,'mm']],cam:[-45,-18],src:['hidden'],
 fus:p=>[['CORNER_R',p.r,'mm','Vertical corner round, made first'],['OH_ANGLE',p.a,'deg','Chamfer from vertical']],
 chk:(p,v)=>{const c=Math.atan(Math.SQRT2*tan(p.a))*180/Math.PI;return v?['ok',`The lean is ${p.a}° everywhere around the loop.`]:[c>45.5?'warn':'ok',`Faces lean ${p.a}°, but the corners lean ${c.toFixed(1)}°.`]},
 build(p,v,e){const t=tan(p.a),C=cos(p.a),w=z=>mn(8,mx(0,z-3))*t,B=5+8*t,hid=Math.atan(Math.SQRT2*t)*180/Math.PI;return{b:[-B,B,-B,B,13],g:B>13?.4:.3,f:[(x,y,z)=>{const s=z>3&&z<11?C:1;if(!v)return mx((mx(ab(x),ab(y))-5-w(z))*s,-z,z-13);const a=ab(x)-5+p.r,b=ab(y)-5+p.r;return mx((H(mx(a,0),mx(b,0))+mn(mx(a,b),0)-p.r-w(z))*s,-z,z-13)}],
  ang:v?null:(x,y,z,a)=>z>2.8&&z<11.3&&ab(ab(x)-ab(y))<.75?mx(a,hid):a}}},
{id:'teardrop',th:2,cat:'shape',name:'Hole through a wall',goals:['hole'],vs:['Round','Teardrop','Flat top'],
 say:'A hole lying on its side has a ceiling. Give it a 45° point, or cut that point flat, and it closes itself.',
 rules:['Up to about 5 mm a plain round hole is fine. Above that the top droops.','The teardrop keeps the full circle, so a round shaft still fits.','The flat top is the neater look: the point is trimmed level with the circle, leaving a bridge of 0.41 × diameter.'],
 ps:[['D','Hole diameter',3,20,.5,10,'mm']],cam:[-68,-18],src:['remove','ult'],
 fus:p=>[['HOLE_D',p.D,'mm','Clear diameter'],['TEAR_H','HOLE_D * 0.7071','mm','Centre to teardrop point']],
 build(p,v){const r=p.D/2,c=r+4,B=r+5,T=c+r*1.42+4;return{b:[-B,B,0,10,T],f:[(x,y,z)=>{const d=z-c,o=H(x,d)-r;let h=o;if(v)h=mn(o,mx((ab(x)+d-r*Math.SQRT2)*.707,r*.7071-d));if(v==2)h=mx(h,d-r);return cut(bx(x,y,z,-B,B,0,10,0,T),h)}]}}},
{id:'arch',th:2,cat:'shape',name:'Window or doorway',goals:['hole','hollow'],vs:['Flat header','Round arch','Pointed arch','Gable'],
 say:'A wide opening in a standing wall works like masonry: the header shape decides whether it can carry itself while being built.',
 rules:['A flat header is a bridge. It is the simplest answer until it passes your bridge limit.','A round arch is steep at the sides but goes flat at the crown, so only small ones print clean.','A pointed arch stays inside 45° when its radius is 1.7 × the span.','A gable at 45° always works and costs half the span in height.'],
 ps:[['s','Opening width',6,34,1,20,'mm']],cam:[-70,-20],src:['ult','bambuBr'],
 fus:p=>[['OPEN_W',p.s,'mm','Opening width'],['ARCH_R','OPEN_W * 1.707','mm','Pointed arch radius'],['GABLE_H','OPEN_W / 2','mm','Gable rise at 45°']],
 build(p,v){const a=p.s/2,R=a/(1-Math.SQRT1_2),q=R-a,rise=[6,a,Math.sqrt(R*R-q*q),a][v],B=a+5,T=8+rise+4;return{b:[-B,B,0,9,T],f:[(x,y,z)=>{const d=z-8;let o=mx(ab(x)-a,d);const up=v==0?mx(ab(x)-a,d-6):v==1?mx(H(x,d)-a,-d):v==2?mx(H(x+q,d)-R,H(x-q,d)-R,-d):mx((ab(x)+d-a)*.707,-d);return cut(bx(x,y,z,-B,B,0,9,0,T),mn(o,up))}]}}},
{id:'feet',cat:'shape',name:'Stacking feet',goals:['stacking','recess'],vs:['Square feet','Gridfinity profile'],
 say:'Feet under a part leave gaps that the floor has to cross. The Gridfinity foot closes that gap with two 45° slopes, so the floor starts on solid material.',
 rules:['The profile from the bed up is 0.8 mm out at 45°, 1.8 mm straight, then 2.15 mm out at 45°. Total 4.75 mm.','The same slopes guide one part into the other when stacking.','Turned over, as a baseplate or a tray floor, the same grid faces up and prints with no overhang.'],
 ps:[],cam:[-62,-12],src:['grid'],
 fus:p=>[['FOOT_A',.8,'mm','Lower 45° step'],['FOOT_B',1.8,'mm','Straight'],['FOOT_C',2.15,'mm','Upper 45° step']],
 build(p,v){const s=z=>z<.8?2.95-z:z<2.6?2.15:z<4.75?4.75-z:-.3;return{b:[-12,12,0,14,8],g:.25,f:[(x,y,z)=>mx(bx(x,y,z,-12,12,0,14,0,8),v?(.25+s(z)-ab(x))*(z>.8&&z<2.6?1:.707):mn(3.2-ab(x),4.75-z))]}}},
{id:'thread',th:2,cat:'shape',name:'Printed threads',goals:['joint'],vs:['Lying down','Standing, 60° thread','Standing, 45° flanks'],
 say:'Print threads with the axis upright. A standard 60° thread leans 60° from vertical, so a custom thread with 45° flanks comes out cleaner.',
 rules:['Threads under M5 are not worth printing. Use a heat-set insert.','Coarse pitch helps: more layers per turn. Aim for at least 10.','An upright bolt is weak in tension across its layers, so use it for caps and knobs, not for load.'],
 ps:[['q','Pitch',1.5,6,.5,4,'mm']],cam:[-50,-22],src:['ult'],
 fus:p=>[['TH_PITCH',p.q,'mm','Thread pitch'],['TH_FLANK',45,'deg','Flank angle from vertical']],
 build(p,v){const P=p.q,A=v==2?45:60,t=tan(A),C=cos(A),B=(x,y,z)=>{const r=H(x,y),u=z/P-Math.atan2(y,x)/6.28318,s=ab(u-Math.round(u))*P,d=mx((r-8+mn(.5*P,mx(0,(s-.08*P)*t)))*C,4-z,z-22),hx=mx(ab(y),ab(y)*.5+ab(x)*.866)-10.5;return mn(d,mx(hx,-z,z-5))};
  return v?{b:[-12.2,12.2,-10.5,10.5,22],f:[B]}:{b:[0,22,-12.2,12.2,21],f:[(x,y,z)=>B(y,z-10.5,x)]}}},
{id:'groove',cat:'bridge',name:'Recess on the bed face',goals:['recess','stacking'],vs:['Plain groove','Chamfered sides','Rib down the middle'],
 say:'A groove or pocket underneath has a ceiling. Narrow ones bridge. Wide ones need sloped sides or a rib to cut the span.',
 rules:['Under 5 mm looks good, up to 10 mm is dependable, past that sags.','Each millimetre of depth taken as a 45° chamfer removes 2 mm of span.','One 1.2 mm rib halves the span and usually disappears in use.'],
 ps:[['W','Groove width',3,34,1,16,'mm'],['D','Depth',1,8,.5,4,'mm']],cam:[-65,-14],src:['ult','bambuBr'],
 fus:p=>[['GRV_W',p.W,'mm','Groove width'],['GRV_D',p.D,'mm','Depth'],['GRV_SPAN','GRV_W - 2 * GRV_D','mm','Bridge left after 45° sides']],
 build(p,v){const w=p.W/2,B=w+6,T=p.D+4;return{b:[-B,B,0,14,T],f:[(x,y,z)=>{let o=mx(v==1?(ab(x)-w+z)*.707:ab(x)-w,z-p.D);if(v==2)o=mx(o,.6-ab(x));return cut(bx(x,y,z,-B,B,0,14,0,T),o)}]}}},
{id:'counterbore',cat:'bridge',name:'Screw hole over a pocket',goals:['hole','recess'],vs:['Plain counterbore','Two-step bridges','Skin to drill out','Countersink'],
 say:'When a screw head pocket faces the bed, the small hole above it starts in mid-air. Two extra layers fix it.',
 rules:['Layer one bridges the pocket and leaves a slot as wide as the screw. Layer two crosses it and leaves a square. The round hole then has edges to sit on.','Or close the pocket with one full skin and drill it out.','If the screw allows it, a countersink at 45° needs nothing extra.','Bambu Studio 2.8 added “Bridge counterbore holes” to do this for you. One user found its partial mode left the bridge out in the 2.8.1 beta, so look at the preview.'],
 ps:[['H','Head pocket',5,16,.5,9,'mm'],['d','Screw hole',2.4,6.5,.1,3.4,'mm']],cam:[-66,-30],cut:.5,src:['bore','float','orcaBr'],
 fus:(p,e)=>[['CB_D',p.H,'mm','Head pocket'],['CLR_D',p.d,'mm','Screw clearance hole'],['LAYER',e.h,'mm','Each bridge step is one layer']],
 chk:p=>p.d>=p.H-1?['warn','The screw hole is nearly as wide as the pocket. There is no shoulder left for the head.']:null,
 build(p,v,e){const h=e.h,k=Math.round(5/h),R=p.H/2,r=mn(p.d/2,R-.3),B=R+4;return{b:[-B,B,-B,B,12],f:[(x,y,z)=>{const q=Math.floor(z/h+1e-6),c=H(x,y);let o;if(v==3)o=z<k*h-R+r?c-R:z<k*h?(c-R+(z-k*h+R-r))*.707:c-r;else if(q<k)o=c-R;else if(v==1&&q==k)o=mx(ab(x)-r,c-R);else if(v==1&&q==k+1)o=mx(ab(x),ab(y))-r;else if(v==2&&q==k)o=1;else o=c-r;return cut(bx(x,y,z,-B,B,-B,B,0,12),o)}]}}},
{id:'boss',cat:'bridge',name:'Screw boss on a wall',goals:['boss','ledge'],vs:['Boss alone','Boss on a slope'],
 say:'A boss halfway up a wall starts in mid-air. Let it grow out of the wall at 45° instead.',
 rules:['Sweep the boss back into the wall at 45°. It uses little material and stiffens the boss.','If the wall is short, run the boss straight down to the floor.','Leave 1.6 mm of wall around a heat-set insert.'],
 ps:[['R','Boss radius',3,8,.5,5,'mm']],cam:[-50,-14],src:['remove'],
 fus:p=>[['BOSS_R',p.R,'mm','Boss radius'],['BOSS_A',45,'deg','Slope back into the wall']],
 build(p,v){const R=p.R,cx=3+R,Y=R+5;return{b:[0,cx+R,-Y,Y,30],f:[(x,y,z)=>{const w=bx(x,y,z,0,3,-Y,Y,0,30),hole=mx(H(x-cx,y)-2,21-z);let b=mx(H(x-cx,y)-R,18-z,z-28,-x);if(v)b=mn(b,mx((H(x-cx+mx(0,18-z),y)-R)*(z<18?.75:1),-x,-z,z-18.2));return cut(mn(w,b),hole)}]}}},
{id:'hinge',cat:'move',name:'Print-in-place hinge',goals:['hinge'],vs:['Round barrel, straight pin','Flat-bottom barrel, cone pins'],
 say:'Printed open and flat, both leaves sit on the bed. The parts to watch are the underside of the barrel and the pin floating inside its hole.',
 rules:['Cone pins hold themselves up at 45° and centre the hinge as it wears. A straight pin has to bridge each knuckle.','Fill the lower quarter of the barrel with 45° sides so it sits flat on the bed.','On an X1C test, 0.25 mm gaps were best, 0.2 turned stiffly and 0.15 fused.','For the leaves to close flat, put the pivot on the closing face.'],
 ps:[['D','Barrel diameter',4,10,.5,7,'mm'],['c','Gap',.1,.5,.05,.25,'mm'],['L','Knuckle length',4,10,.5,6,'mm']],cam:[-152,18],cut:.5,src:['x1c','pip','jlc','mit'],
 fus:p=>[['BARREL_D',p.D,'mm','Barrel diameter'],['HINGE_GAP',p.c,'mm','Gap everywhere it moves'],['KNUCKLE_L',p.L,'mm','Knuckle length'],['CONE_A',45,'deg','Cone pin half angle'],['PIVOT_Z','BARREL_D / 2','mm','Pivot on the closing face']],
 chk:p=>gapCheck(p.c),
 build(p,v){const R=p.D/2,c=p.c,L=p.L,Y=3*L,W=R+c+5,m1=L,m2=2*L,rp=R-.9,cl=mn(rp-.4,L/2-c-.3),
   pin=(x,y,z)=>{const r=H(x,z-R);if(!v)return r-R*.45;const a=mx((r-rp+(y-m1))*.707,y-m1-cl),b=mx((r-rp+(m2-y))*.707,m2-y-cl);return mn(a,b)},
   bar=(x,z)=>{const o=H(x,z-R)-R;return v?mn(o,mx((ab(x)-z-.4142*R)*.707,ab(x)-R,z-R*.35,-z)):o},
   mid=y=>mx(m1+c-y,y-m2+c),out=y=>mx(-y,y-Y,mn(y-m1,m2-y));
  return{ax:'x',zoom:1.55,b:[-W,W,0,Y,2*R],g:mx(.1,mn(.16,c*.62)),f:[
   (x,y,z)=>{const k=mx(bar(x,z),out(y)),lf=mx(-W-x,x+(y>m1&&y<m2?R+c:0),-z,z-R,-y,y-Y,x+c/2),pn=mx(pin(x,y,z),m1-.3-y,y-m2+.3);return mn(k,lf,pn)},
   (x,y,z)=>{const k=mx(bar(x,z),mid(y)),ins=y>m1+c&&y<m2-c,lf=mx(x-W,(ins?0:R+c)-x,-z,z-R,-y,y-Y,c/2-x);return mx(mn(k,lf),-(mx(pin(x,y,z),m1-1-y,y-m2+1)-c))}],
   mv:['Close the hinge',180,(g,m)=>pivot(g[1],0,R,m)]}}},
{id:'slider',cat:'move',name:'Captive slider',goals:['joint','latch'],vs:['T-slot','Dovetail rail'],
 say:'A slide that prints inside its own rail. Square lips hang in the air. Leaning rails hold the slider just as well and support themselves.',
 rules:['Keep the slider flat on the bed and lean the rails over it at 45° or less.','The gap leans too, so a given clearance is a little tighter than the same gap in a straight wall.','Chamfer the bed edges of both parts or first-layer flare will weld them.'],
 ps:[['a','Rail lean from vertical',15,60,1,40,'°'],['c','Gap',.1,.5,.05,.3,'mm']],cam:[-62,-30],src:['x1c','pip'],
 fus:p=>[['RAIL_A',p.a,'deg','Rail lean from vertical'],['RAIL_GAP',p.c,'mm','Gap']],chk:p=>gapCheck(p.c),
 build(p,v){const t=tan(p.a),C=cos(p.a),c=p.c,S=(x,z)=>v?(ab(x)-mx(2.5,9-z*t))*C:mx(z<3?ab(x)-9:ab(x)-5,-1),S2=(x,z)=>v?S(x,z)-c:mn(mx(ab(x)-9-c,z-3-c),ab(x)-5-c);
  return{b:[-14,14,0,24,6],g:mx(.12,mn(.2,c*.62)),f:[(x,y,z)=>cut(bx(x,y,z,-14,14,0,24,0,6),mx(S2(x,z),y-20-c)),(x,y,z)=>mx(S(x,z),-y,y-20,-z,z-6)],mv:['Slide it',100,(g,m)=>g[1].position.set(0,-m*.15,0),55]}}},
{id:'latch',th:1,cat:'move',name:'Snap latch',goals:['latch'],vs:['Standing, square hook','Standing, 45° hook','Lying flat'],
 say:'The catch under a hook is an overhang when the arm stands up. Lying flat removes the overhang and makes the arm far stronger.',
 rules:['Printed flat, the arm bends along its layers. Standing, it bends across them and can snap at the root.','Long and thin beats short and thick. Doubling the length cuts the strain to a quarter.','Round the root to at least half the arm thickness.','If it must stand, keep the catch at 45°. It then lets go under a hard pull, which can be useful.'],
 ps:[['L','Arm length',8,28,1,16,'mm'],['t','Arm thickness',.8,3,.1,1.6,'mm'],['d','Hook depth',.5,3.5,.1,1.8,'mm']],cam:[-60,-12],src:['snap'],
 fus:p=>[['ARM_L',p.L,'mm','Arm length'],['ARM_T',p.t,'mm','Arm thickness'],['HOOK_D',p.d,'mm','Hook depth'],['ROOT_R','ARM_T / 2','mm','Root fillet, minimum']],
 chk:p=>{const e=150*p.t*p.d/p.L**2;return[e>2?'warn':'ok',`Bending the hook clear strains the arm about ${e.toFixed(1)}%. Compare that with your filament’s data sheet; lower is safer.`]},
 build(p,v){const{L,t,d}=p,T=L+3,r=t*.6,F=(a,b,c)=>{const arm=mx(-a,a-t,-b,b-T,-c,c-7),base=mx(-5-a,a-t-6,-b,b-3,-c,c-7),fl=mx(-c,c-7,mn(mx(a-t-r,t-a,3-b,b-3-r,r-H(a-t-r,b-3-r)),mx(-r-a,a,3-b,b-3-r,r-H(a+r,b-3-r)))),top=(a-t)-d*mn(1,(T-b)/1.6);
   const hk=mx(t-.2-a,a-t-d,top,-c,c-7,b-T,v==1?((a-t)-(b-(T-2.6-d)))*.707:T-2.6-b);return mn(arm,base,fl,hk)};
  const lo=-5,hi=mx(t+6,t+d);return v==2?{cam:[-50,30],b:[lo,hi,0,T,7],g:.2,f:[(x,y,z)=>F(x,y,z)]}:{b:[lo,hi,0,7,T],g:.2,f:[(x,y,z)=>F(x,z,y)]}}},
{id:'flex',cat:'move',name:'Living hinge',goals:['hinge','latch'],vs:['Strip at mid height','Strip on the bed'],
 say:'A thin strip that bends. Keep it on the bed and it is just two layers, laid down in one pass.',
 rules:['0.4 to 0.6 mm thick, and never fewer than two layers.','Run the print lines across the hinge, from plate to plate, not along the fold.','Best in TPU or nylon. PLA cracks after a few bends. PETG lasts a little longer, so treat it as a fold-once part.'],
 ps:[['L','Strip length',2,16,.5,6,'mm'],['t','Strip thickness',.2,1,.1,.4,'mm']],cam:[-55,-18],src:['live'],
 fus:p=>[['FLEX_L',p.L,'mm','Strip length'],['FLEX_T',p.t,'mm','Strip thickness']],
 chk:(p,v,e)=>p.t/e.h<1.9?['warn',`${p.t} mm is fewer than two layers at ${e.h} mm.`]:p.t>.6?['warn',`${p.t} mm is thicker than the 0.4 to 0.6 mm guide and will be stiff.`]:['ok',`${p.t} mm is ${Math.round(p.t/e.h)} layers.`],
 build(p,v){const l=p.L/2,z=v?0:1.6;return{b:[-l-11,l+11,0,14,3.6],g:.25,f:[(x,y,q)=>mn(mx(l-ab(x),ab(x)-l-11,-y,y-14,-q,q-3.6),mx(ab(x)-l-.5,-y,y-14,z-q,q-z-p.t))]}}},
{id:'fins',cat:'aid',name:'Snap-off fins',goals:['ledge','recess'],vs:['Bare ledge','Fins drawn in CAD'],
 say:'When the shape cannot change, draw your own support: thin fins that stop one layer short, so they hold the plastic up and then snap away.',
 rules:['Stop the fin one layer below the part (0.2 mm). At zero it welds. At two layers it comes off easier but leaves a rougher face.','Fins 0.8 to 1.2 mm thick, with a slightly wider foot on the bed.','Keep 0.4 to 0.8 mm between a fin and any wall beside it.','Space the fins by your bridge limit, closer where the face shows.'],
 ps:[['P','Ledge depth',8,34,1,24,'mm'],['s','Fin spacing',3,16,.5,8,'mm']],cam:[-62,-10],src:['dream','own'],
 fus:(p,e)=>[['FIN_T',.84,'mm','Fin thickness, two lines'],['FIN_GAP',e.h,'mm','One layer below the part'],['FIN_SPACE',p.s,'mm','Fin spacing']],
 build(p,v,e){const h=e.h,k=Math.round(14/h),zl=k*h,x1=5+p.P,n=mx(1,Math.ceil((p.P-.84)/p.s)),st=(p.P-.84)/n,xs=[...Array(n)].map((_,i)=>x1-.42-i*st).filter(x=>x>6.2);
  const A=(x,y,z)=>mn(bx(x,y,z,0,5,0,14,0,zl+3),bx(x,y,z,4,x1,0,14,zl,zl+3));return{b:[0,x1+1,0,14,zl+3],f:v?[A,(x,y,z)=>mx(mn(...xs.map(q=>ab(x-q)))-.42-mx(0,.8-z),.05-y,y-13.95,-z,z-(k-1)*h)]:[A],aid:v?1:0}}}
];
function pivot(g,x,z,deg){const a=rad(-deg);g.rotation.y=a;const c=Math.cos(a),s=Math.sin(a);g.position.set(x-(x*c+z*s),0,z-(-x*s+z*c))}

// Slices a shape into layers and checks what each layer stands on.
// Classes: 1 slope inside limit, 2 bridge inside limit, 3 past the limit but a small step, 4 hangs in the air, 5 bridge too long, 6 starts in mid-air
const LINE=.55; // how far one layer may step out, a little over one line width
function slice(m,e,coarse){
 const [x0,x1,y0,y1,z1]=m.b,h=e.h,auto=Math.max(.24,Math.sqrt((x1-x0)*(y1-y0)/9000)),g=(m.g||auto)*(coarse||1);
 const nx=Math.ceil((x1-x0)/g)+3,ny=Math.ceil((y1-y0)/g)+3,nz=Math.round(z1/h),N=nx*ny,ox=(x0+x1)/2-(nx-1)*g/2,oy=(y0+y1)/2-(ny-1)*g/2;
 const V=m.f.map(()=>new Float32Array(N*nz)),U=new Uint8Array(N*nz),C=new Uint8Array(N*nz);
 for(let b=0;b<m.f.length;b++){const f=m.f[b],v=V[b];let i=0;for(let k=0;k<nz;k++){const z=(k+.5)*h;for(let j=0;j<ny;j++){const y=oy+j*g;for(let a=0;a<nx;a++,i++){let q=f(ox+a*g,y,z);if(q>-1e-6&&q<1e-6)q=1e-6;v[i]=q;if(q<0)U[i]=b+1}}}}
 const aid=m.aid?m.aid+1:0,area=Array.from({length:nz},()=>new Float32Array(7)),sup=new Uint8Array(N),dist=new Float32Array(N),dirs=[[1,0,1],[0,1,1],[1,1,1.414],[1,-1,1.414]];
 const rr=Math.ceil(h*Math.tan(Math.min(e.lim,75)*Math.PI/180)/g+.5);
 let span=0;
 for(let k=1;k<nz;k++){const K=k*N,P=K-N,bad=[],slope=[];
  for(let i=0;i<N;i++){const u=U[K+i];sup[i]=0;if(!u)continue;if(U[P+i]||(aid&&k>1&&U[P-N+i]==aid)){sup[i]=1;if(!U[P+i]){C[K+i]=2;area[k][2]+=g*g}continue}
   const f=m.f[u-1],v=V[u-1],a=v[K+i],b=v[P+i],x=ox+(i%nx)*g,y=oy+(i/nx|0)*g,z=(k-.5+(b>0?b/(b-a):0))*h,d=.03;
   const gz=(b-a)/h,c=f(x,y,z),gx=Math.max(Math.abs(f(x+d,y,z)-c),Math.abs(f(x-d,y,z)-c))/d,gy=Math.max(Math.abs(f(x,y+d,z)-c),Math.abs(f(x,y-d,z)-c))/d;let an=Math.atan2(gz,Math.hypot(gx,gy))*180/Math.PI;if(m.ang)an=m.ang(x,y,z,an);
   (an<=e.lim+1.5?slope:bad).push(i)}
  // a slope only counts if real material sits within one step of it
  for(const i of slope){let ok=false;for(let dy=-rr;dy<=rr&&!ok;dy++)for(let dx=-rr;dx<=rr;dx++){const n=i+dx+dy*nx;if(sup[n]==1&&U[K+n]==U[K+i]){ok=true;break}}if(ok){C[K+i]=1;area[k][1]+=g*g}else bad.push(i)}
  for(const i of slope)if(C[K+i]==1)sup[i]=2;
  const seen=new Set(bad);
  while(seen.size){const s=seen.values().next().value,comp=[s];seen.delete(s);
   for(let q=0;q<comp.length;q++)for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const n=comp[q]+dx+dy*nx;if(seen.has(n)){seen.delete(n);comp.push(n)}}
   for(const i of comp)dist[i]=1e9;let q=[],an=false;
   for(const i of comp)for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++)if(sup[i+dx+dy*nx]){an=true;const w=g*(dx&&dy?1.414:1);if(w<dist[i]){dist[i]=w;q.push(i)}}
   if(!an){for(const i of comp){C[K+i]=6}area[k][6]+=comp.length*g*g;continue}
   for(let r=0;r<q.length;r++){const i=q[r];for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const n=i+dx+dy*nx;if(U[K+n]&&!sup[n]){const w=dist[i]+g*(dx&&dy?1.414:1);if(w<dist[n]-1e-4){dist[n]=w;q.push(n)}}}}
   let best=null;
   for(const[dx,dy,w]of dirs){const st=dx+dy*nx,sp=new Float32Array(comp.length);let un=0,mxs=0;
    comp.forEach((i,c)=>{let n=1,ok=true;for(const sg of[1,-1]){let p=i+sg*st;while(U[K+p]&&!sup[p]){p+=sg*st;n++}if(!U[K+p]){ok=false;break}}if(ok){sp[c]=n*g*w;mxs=Math.max(mxs,sp[c])}else un++});
    if(!best||un<best.un||(un==best.un&&mxs<best.mxs))best={sp,un,mxs}}
   comp.forEach((i,c)=>{const s=best.sp[c],t=s?(s<=e.br+g?2:5):dist[i]<=LINE?3:4;C[K+i]=t;area[k][t]+=g*g;if(s>span)span=s})}
 }
 return{m,e,g,nx,ny,nz,N,ox,oy,V,U,C,area,span}}
const HUE={0:[.90,.90,.885],b:[.44,.44,.43],1:[.42,.66,.50],2:[.87,.655,0],3:[.90,.56,.50],4:[.75,.07,0],5:[.75,.07,0],6:[.50,.03,0],bed:[.70,.70,.68]};
function mesh(s,b,cutAt,only){ // only = one layer's top face, for a part-finished print
 const{g,nx,ny,nz,N,ox,oy,V,C,e}=s,h=e.h,v=V[b],start=[0],base=b?HUE.b:HUE[0],lo=base.map(x=>x*.8),cy=cutAt??-1e9,cx=s.m.ax=='x';
 let cap=1<<17,n=0,pos=new Float32Array(cap*3),nor=new Float32Array(cap*3),col=new Float32Array(cap*3);
 const grow=()=>{cap*=2;[pos,nor,col]=[pos,nor,col].map(a=>{const q=new Float32Array(cap*3);q.set(a);return q})};
 const vert=(x,y,z,nX,nY,nZ,q)=>{const i=n*3;pos[i]=x;pos[i+1]=y;pos[i+2]=z;nor[i]=nX;nor[i+1]=nY;nor[i+2]=nZ;col[i]=q[0];col[i+1]=q[1];col[i+2]=q[2];n++};
 const px=new Float64Array(8),py=new Float64Array(8),w=new Float64Array(4),out=[];let m=0;
 const fan=(z,up,q)=>{for(let i=2;i<m;i++){const a=up?i-1:i,c=up?i:i-1,u=up?1:-1;vert(px[0],py[0],z,0,0,u,q);vert(px[a],py[a],z,0,0,u,q);vert(px[c],py[c],z,0,0,u,q)}};
 const val=(k,i,j)=>{if(k<0||k>=nz)return 1;const a=v[k*N+i],c=cy-(cx?ox+(i%nx)*g:oy+j*g);return a>c?a:c||1e-6};
 const layer=k=>{const zb=k*h,zt=zb+h;
  for(let j=0;j<ny-1;j++){const y=oy+j*g;let r0=0,r1=-1,rt=false,rb=false,rq=null;
   const flush=()=>{if(r1<0)return;const xa=ox+r0*g,xb=ox+r1*g;px[0]=xa;py[0]=y;px[1]=xb;py[1]=y;px[2]=xb;py[2]=y+g;px[3]=xa;py[3]=y+g;m=4;if(rt)fan(zt,true,base);if(rb)fan(zb,false,rq);r1=-1};
   for(let a=0;a<nx-1;a++){const i=j*nx+a;w[0]=val(k,i,j);w[1]=val(k,i+1,j);w[2]=val(k,i+1+nx,j+1);w[3]=val(k,i+nx,j+1);
    const c=(w[0]<0)+(w[1]<0)+(w[2]<0)+(w[3]<0);if(!c){flush();continue}
    const top=only!=null||val(k+1,i,j)>=0||val(k+1,i+1,j)>=0||val(k+1,i+1+nx,j+1)>=0||val(k+1,i+nx,j+1)>=0,
     bot=only==null&&(k==0||val(k-1,i,j)>=0||val(k-1,i+1,j)>=0||val(k-1,i+1+nx,j+1)>=0||val(k-1,i+nx,j+1)>=0);
    let q=HUE.bed;if(k&&bot){const K=k*N;let cl=0;if(w[0]<0)cl=C[K+i];if(w[1]<0)cl=Math.max(cl,C[K+i+1]);if(w[2]<0)cl=Math.max(cl,C[K+i+1+nx]);if(w[3]<0)cl=Math.max(cl,C[K+i+nx]);q=cl?HUE[cl]:base}
    if(c==4){if(!top&&!bot){flush();continue}if(r1>=0&&rt==top&&rb==bot&&rq==q)r1=a+1;else{flush();r0=a;r1=a+1;rt=top;rb=bot;rq=q}continue}
    flush();if(n+60>cap)grow();m=0;out.length=0;const x=ox+a*g;
    for(let r=0;r<4;r++){const r2=(r+1)&3,ax=r==1||r==2?x+g:x,ay=r>1?y+g:y;if(w[r]<0){px[m]=ax;py[m++]=ay}if((w[r]<0)!=(w[r2]<0)){const bX=r2==1||r2==2?x+g:x,bY=r2>1?y+g:y,t=w[r]/(w[r]-w[r2]);if(w[r]<0)out.push(m);px[m]=ax+(bX-ax)*t;py[m++]=ay+(bY-ay)*t}}
    if(top)fan(zt,true,base);if(bot)fan(zb,false,q);
    if(only==null)for(const r of out){const s2=(r+1)%m,X=px[r],Y=py[r],X2=px[s2],Y2=py[s2],l=Math.hypot(X2-X,Y2-Y)||1,nX=(Y2-Y)/l,nY=(X-X2)/l;
     vert(X,Y,zb,nX,nY,0,lo);vert(X2,Y2,zb,nX,nY,0,lo);vert(X2,Y2,zt,nX,nY,0,base);vert(X,Y,zb,nX,nY,0,lo);vert(X2,Y2,zt,nX,nY,0,base);vert(X,Y,zt,nX,nY,0,base)}
   }flush();if(n+60>cap)grow()}start.push(n)};
 if(only!=null)layer(only-1);else for(let k=0;k<nz;k++)layer(k);
 return{pos:pos.slice(0,n*3),nor:nor.slice(0,n*3),col:col.slice(0,n*3),start}}
function verdict(s){const t=new Float32Array(7),first={};s.area.forEach((a,k)=>{for(let c=1;c<7;c++){t[c]+=a[c];if(a[c]>.3&&first[c]==null)first[c]=k}});
 let big=t[4]+t[5]+t[6];if(big<=2){t[3]+=big;first[3]??=first[4]??first[5]??first[6];t[4]=t[5]=t[6]=big=0}const lv=big?2:t[3]>1.5?1:0;return{t,first,lv,big}}

const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const GO=[['','Everything'],['hole','A hole'],['recess','A recess underneath'],['ledge','A ledge'],['edge','A soft edge'],['boss','A screw boss'],['hinge','A hinge'],['latch','A latch'],['joint','A joint'],['stacking','Stacking'],['hollow','Something hollow'],['strength','A strong bracket']];
const byId=Object.fromEntries(LIB.map(l=>[l.id,l]));
let store={};try{store=JSON.parse(localStorage.getItem('sfl')||'{}')||{}}catch(e){}
const E={h:[.12,.2,.28].includes(store.h)?store.h:.2,lim:store.lim>=30&&store.lim<=75?store.lim:45,br:store.br>=3&&store.br<=30?store.br:10};
const P={};for(const l of LIB){P[l.id]={};for(const q of l.ps){const s=store.p?.[l.id]?.[q[0]];P[l.id][q[0]]=s>=q[2]&&s<=q[3]?s:q[5]}}
const VER={};for(const l of LIB)VER[l.id]=0;
const save=()=>{try{localStorage.setItem('sfl',JSON.stringify({h:E.h,lim:E.lim,br:E.br,p:P}))}catch(e){}};
let cur=null,sol=null,ver=0,K=0,cutv=0,mot=0,groups=[],caps=[],starts=[];
// ---- 3D view
let R3=null,scene,cam,root,bed,light,mat;const O={yaw:0,pit:0,zoom:1,c:[0,0,0],r:30};
try{R3=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,preserveDrawingBuffer:true});scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(28,1,.5,2000);cam.up.set(0,0,1);
 scene.add(new THREE.HemisphereLight(0xffffff,0xf0f0ec,.74));light=new THREE.DirectionalLight(0xffffff,.42);scene.add(light,light.target);mat=new THREE.MeshLambertMaterial({vertexColors:true});root=new THREE.Group();scene.add(root)}catch(e){R3=null}
const geo=q=>{const g=new THREE.BufferGeometry();for(const[n,a]of[['position',q.pos],['normal',q.nor],['color',q.col]])g.setAttribute(n,new THREE.BufferAttribute(a,3));return g};
const wipe=g=>{g.traverse(o=>o.geometry?.dispose());g.clear()};
function aim(o,w,h){cam.aspect=w/h;const f=Math.min(1,cam.aspect*.92),d=o.r/Math.sin(14*Math.PI/180)/f*1.0/o.zoom,y=rad(o.yaw),p=rad(o.pit);cam.position.set(o.c[0]+d*Math.cos(p)*Math.cos(y),o.c[1]+d*Math.cos(p)*Math.sin(y),o.c[2]+d*Math.sin(p));cam.lookAt(...o.c);cam.updateProjectionMatrix();
 light.target.position.set(...o.c);const s=new THREE.Vector3(-.5,.75,.6).applyQuaternion(cam.quaternion);light.position.set(o.c[0]+s.x*50,o.c[1]+s.y*50,o.c[2]+s.z*50)}
function bedLines(b){const g=[],x0=Math.floor(b[0]/5)*5-5,x1=Math.ceil(b[1]/5)*5+5,y0=Math.floor(b[2]/5)*5-5,y1=Math.ceil(b[3]/5)*5+5;for(let x=x0;x<=x1;x+=5)g.push(x,y0,-.03,x,y1,-.03);for(let y=y0;y<=y1;y+=5)g.push(x0,y,-.03,x1,y,-.03);const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array(g),3));return new THREE.LineSegments(q,new THREE.LineBasicMaterial({color:0xb4b4af,transparent:true,opacity:.75}))}
const frame=b=>({c:[(b[0]+b[1])/2,(b[2]+b[3])/2,b[4]/2],r:Math.hypot(b[1]-b[0],b[3]-b[2],b[4])/2});
let need=false;const draw=()=>{if(!R3||need)return;need=true;requestAnimationFrame(()=>{need=false;const w=$('gl').clientWidth,h=$('gl').clientHeight;if(!w||!h)return;const pr=Math.min(2,devicePixelRatio||1);R3.setPixelRatio(pr);R3.setSize(w,h,false);R3.setClearColor(0xF4F4F2);aim(O,w,h);R3.render(scene,cam)})};
// ---- solve and show
const param=()=>P[cur.id];
function solve(){const m=cur.build(param(),ver,E);sol=slice(m,E);K=sol.nz;build();show()}
function build(){if(!R3)return;wipe(root);groups=[];starts=[];const m=sol.m,y=cutPos();
 m.f.forEach((_,b)=>{const q=mesh(sol,b,cutv>0?y:null),g=new THREE.Group(),me=new THREE.Mesh(geo(q),mat),cp=new THREE.Group();g.add(me,cp);root.add(g);groups.push(g);starts.push(q.start)});
 root.add(bedLines(m.b));if(m.mv)m.mv[2](groups,mot);layers()}
const cutAt=(m,t)=>m.ax=='x'?m.b[0]+(m.b[1]-m.b[0])*t:m.b[2]+(m.b[3]-m.b[2])*t,cutPos=()=>cutAt(sol.m,cutv);
function layers(){$('lay').max=sol.nz;$('lay').value=K;const y=cutPos();if(R3)groups.forEach((g,b)=>{g.children[0].geometry.setDrawRange(0,starts[b][K]);wipe(g.children[1]);if(K<sol.nz)g.children[1].add(new THREE.Mesh(geo(mesh(sol,b,cutv>0?y:null,K)),mat))});
 $('layo').textContent=`${(K*E.h).toFixed(1)} mm, ${K} of ${sol.nz}`;bar();draw()}
function bar(){const c=$('bar'),w=c.width=Math.max(60,c.clientWidth*2),h=c.height=32,x=c.getContext('2d');x.fillStyle='#d2d2ce';x.fillRect(0,0,w,h);sol.area.forEach((a,k)=>{const q=a[4]+a[5]+a[6]>.3?'#BF1200':a[3]>.3?'#E58F80':a[2]>.3?'#DFA700':a[1]>.3?'#6BA880':'';if(q){x.fillStyle=q;x.fillRect(k/sol.nz*w,0,Math.max(2,w/sol.nz+.6),h)}});x.fillStyle='#161616';x.fillRect(Math.min(w-3,K/sol.nz*w),0,3,h)}
const RES=['Prints clean','May droop','Needs support'];
function show(){const d=verdict(sol),mmz=k=>((k)*E.h).toFixed(1);$('res').textContent=RES[d.lv];$('res').className=['ok','warn','bad'][d.lv];
 $('span').textContent=sol.span?sol.span.toFixed(1)+' mm':'none';$('hang').textContent=d.big>.5?d.big.toFixed(0)+' mm²':'0 mm²';
 const L=[],t=d.t,go=c=>d.first[c]!=null?`<button data-k="${d.first[c]+1}">Show at ${mmz(d.first[c]+1)} mm</button>`:'';
 if(t[6]>.5)L.push(['bad',`Something starts in mid-air (${t[6].toFixed(0)} mm²).`,go(6)]);
 if(t[4]>.5)L.push(['bad',`${t[4].toFixed(0)} mm² hangs with nothing on the far side to reach.`,go(4)]);
 if(t[5]>.5)L.push(['bad',`A ${sol.span.toFixed(1)} mm bridge is past your ${E.br} mm limit.`,go(5)]);
 if(t[3]>1.5)L.push(['warn',`${t[3].toFixed(0)} mm² leans past your ${E.lim}° limit in small steps. It should hold but look rough.`,go(3)]);
 if(t[2]>.5)L.push(['ok',t[5]>.5?`Shorter bridges are fine.`:`Bridges ${sol.span.toFixed(1)} mm, inside your ${E.br} mm limit.`,go(2)]);
 if(t[1]>.5&&d.lv<2)L.push(['ok',`Sloped faces stay inside your ${E.lim}° limit.`,go(1)]);
 if(!L.length)L.push(['ok','Every layer sits fully on the one below.','']);
 const x=cur.chk?.(param(),ver,E);if(x)L.push([x[0],x[1],'']);
 $('find').innerHTML=L.map(([c,s,b])=>`<li><span class="${c}">${esc(s)}</span>${b}</li>`).join('');
 $('fus').textContent=cur.fus(param(),E).map(r=>`// ${r[3]}\n${r[0]} = ${typeof r[1]=='number'?+r[1].toFixed(3):r[1]} ${r[2]}`).join('\n')}
let pend=0;const later=()=>{if(pend)return;pend=setTimeout(()=>{pend=0;solve()},30)};
const outv=(q,v)=>`${+(+v).toFixed(2)}${q[6]=='°'?'°':' '+q[6]}`;
function controls(){const m=cur.build(param(),ver,E);$('ctl').innerHTML=cur.ps.map(q=>`<label class="s" for="p-${q[0]}"><span>${q[1]}<output id="o-${q[0]}">${outv(q,param()[q[0]])}</output></span><input type="range" id="p-${q[0]}" data-p="${q[0]}" min="${q[2]}" max="${q[3]}" step="${q[4]}" value="${param()[q[0]]}"></label>`).join('')
 +`<label class="s" for="cutr"><span>Slice it open<output id="cuto">${Math.round(cutv*100)}%</output></span><input type="range" id="cutr" min="0" max="95" step="1" value="${cutv*100}"></label>`
 +(m.mv?`<label class="s" for="mot"><span>${m.mv[0]}<output id="moto"></output></span><input type="range" id="mot" min="0" max="${m.mv[1]}" step="1" value="${mot}"></label>`:'')+(cur.ps.length?`<button id="reset">Reset sizes</button>`:'')}
function setVer(v){ver=VER[cur.id]=v;const m=cur.build(param(),v,E);mot=m.mv?.[3]||0;cutv=m.cut??cur.cut??0;[...$('vs').children].forEach((b,i)=>b.setAttribute('aria-pressed',i==v));controls();O.c=frame(m.b).c;O.r=frame(m.b).r;home();solve()}
const home=()=>{const m=cur.build(param(),ver,E);[O.yaw,O.pit]=m.cam||cur.cam;O.zoom=m.zoom||1};
function open(id,scroll){cur=byId[id]||byId.ledge;stop();$('cat').textContent=CATS.find(c=>c[0]==cur.cat)[1];$('name').textContent=cur.name;$('say').textContent=cur.say;$('vs').innerHTML=cur.vs.map(v=>`<button>${v}</button>`).join('');
 $('rules').innerHTML=cur.rules.map(r=>`<li>${esc(r)}</li>`).join('');
 $('src').innerHTML='Sources: '+cur.src.map(s=>`<a href="${SRC[s][1]}">${SRC[s][0]}</a>`).join(', ');
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.hash=='#'+cur.id));document.querySelectorAll('.card').forEach(a=>a.classList.toggle('on',a.dataset.id==cur.id));$('pick').value=cur.id;setVer(VER[cur.id]);logs();
 if(scroll)document.querySelector('main').scrollIntoView({block:'start'})}
// ---- print animation
let tm=0;const stop=()=>{clearInterval(tm);tm=0;$('play').textContent='Print it'};
$('play').onclick=()=>{if(tm)return stop();if(K>=sol.nz)K=0;const st=Math.max(1,Math.round(sol.nz/90));$('play').textContent='Pause';tm=setInterval(()=>{K=Math.min(sol.nz,K+st);layers();if(K>=sol.nz)stop()},50)};
$('lay').oninput=e=>{stop();K=+e.target.value;layers()};
$('find').onclick=e=>{const b=e.target.closest('[data-k]');if(b){stop();K=+b.dataset.k;layers()}};
$('ctl').oninput=e=>{const t=e.target;if(t.dataset.p){param()[t.dataset.p]=+t.value;$('o-'+t.dataset.p).textContent=outv(cur.ps.find(q=>q[0]==t.dataset.p),t.value);save();stop();const f=frame(cur.build(param(),ver,E).b);O.c=f.c;O.r=f.r;later()}
 else if(t.id=='cutr'){cutv=t.value/100;$('cuto').textContent=t.value+'%';const k=K;build();K=k;layers()}
 else if(t.id=='mot'){mot=+t.value;stop();if(cutv&&sol.m.ax){cutv=0;$('cutr').value=0;$('cuto').textContent='0%';build()}if(K<sol.nz){K=sol.nz;layers()}sol.m.mv[2](groups,mot);draw()}};
$('ctl').onclick=e=>{if(e.target.id=='reset'){for(const q of cur.ps)param()[q[0]]=q[5];save();setVer(ver)}};
$('vs').onclick=e=>{const i=[...$('vs').children].indexOf(e.target);if(i>=0){stop();setVer(i)}};
$('cams').onclick=e=>{const c=e.target.dataset.c;if(!c)return;if(c=='home')home();else[O.yaw,O.pit]=c=='below'?[-60,-52]:c=='above'?[-60,42]:[-90,4];draw()};
// drag to turn, pinch or ctrl-wheel to zoom
{const c=$('gl'),pt=new Map();let pd=0;c.onpointerdown=e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);try{c.setPointerCapture(e.pointerId)}catch(_){}};c.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p)return;if(pt.size==1){O.yaw-=(e.clientX-p[0])*.45;O.pit=Math.max(-88,Math.min(88,O.pit+(e.clientY-p[1])*.4))}pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size==2){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)O.zoom=Math.max(.5,Math.min(8,O.zoom*d/pd));pd=d}draw()};
 c.onpointerup=c.onpointercancel=e=>{pt.delete(e.pointerId);pd=0};c.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey)return;e.preventDefault();O.zoom=Math.max(.5,Math.min(8,O.zoom*Math.exp(-(e.deltaY||e.deltaX)*.004)));draw()},{passive:false})}
$('copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText($('fus').textContent)}catch(e){ok=false}$('copy').textContent=ok?'Copied':'Select and copy';setTimeout(()=>$('copy').textContent='Copy',1600)};
// ---- limits
function lims(){$('lim').value=E.lim;$('br').value=E.br;$('layerh').value=E.h;$('limo').textContent=E.lim+'°';$('bro').textContent=E.br+' mm';$('lims').textContent=`From vertical. In slicer terms that is a ${90-E.lim}° slope. 45° is the safe rule. X1C test pieces have held up to about 70°.`}
for(const[i,k]of[['lim','lim'],['br','br'],['layerh','h']])$(i).oninput=e=>{E[k]=+e.target.value;save();lims();stop();later();clearTimeout(tt);tt=setTimeout(thumbs,900)};let tt=0;
// ---- library
$('nav').innerHTML=CATS.map(c=>`<b>${c[1]}</b>`+LIB.filter(l=>l.cat==c[0]).map(l=>`<a href="#${l.id}">${l.name}</a>`).join('')).join('');
$('pick').innerHTML=CATS.map(c=>`<optgroup label="${c[1]}">`+LIB.filter(l=>l.cat==c[0]).map(l=>`<option value="${l.id}">${l.name}</option>`).join('')+'</optgroup>').join('');
$('pick').onchange=e=>{location.hash=e.target.value};
$('chips').innerHTML=GO.map(([k,n],i)=>`<button data-g="${k}" aria-pressed="${!i}">${n}</button>`).join('');
$('chips').onclick=e=>{const g=e.target.dataset.g;if(g==null)return;[...$('chips').children].forEach(b=>b.setAttribute('aria-pressed',b==e.target));document.querySelectorAll('.card').forEach(c=>c.hidden=g&&!byId[c.dataset.id].goals.includes(g))};
$('grid').innerHTML=LIB.map(l=>`<button class="card" data-id="${l.id}"><canvas width="440" height="330"></canvas><span><strong>${l.name}</strong><small>${CATS.find(c=>c[0]==l.cat)[1]}</small></span></button>`).join('');
$('grid').onclick=e=>{const c=e.target.closest('.card');if(!c)return;if(location.hash=='#'+c.dataset.id)open(c.dataset.id,true);else location.hash=c.dataset.id;document.querySelector('main').scrollIntoView({block:'start'})};
let run=0;function thumbs(){if(!R3)return;const my=++run;let i=0;const next=()=>{if(my!=run||i>=LIB.length)return;const l=LIB[i++],v=l.th??1,p=Object.fromEntries(l.ps.map(q=>[q[0],q[5]])),m=l.build(p,v,{...E,h:.28}),s=slice(m,{...E,h:.28},1.35),ct=m.cut??l.cut??0,y=cutAt(m,ct),vc=m.cam||l.cam;if(m.mv)m.t0=m.mv[3]||0;
 const g=new THREE.Group();m.f.forEach((_,b)=>g.add(new THREE.Mesh(geo(mesh(s,b,ct>0?y:null)),mat)));if(m.t0)m.mv[2](g.children,m.t0);root.visible=false;scene.add(g);R3.setPixelRatio(1);R3.setSize(440,330,false);R3.setClearColor(0xF4F4F2);aim({...frame(m.b),yaw:vc[0],pit:vc[1],zoom:1.12*(m.zoom||1)},440,330);R3.render(scene,cam);
 const c=document.querySelector(`.card[data-id="${l.id}"] canvas`);c.getContext('2d').drawImage($('gl'),0,0,440,330);scene.remove(g);wipe(g);root.visible=true;
 const w=$('gl').clientWidth,h=$('gl').clientHeight;R3.setPixelRatio(Math.min(2,devicePixelRatio||1));R3.setSize(w,h,false);aim(O,w,h);R3.render(scene,cam);setTimeout(next,40)};next()}
// ---- print log, kept in this browser
let rows=[];const local=()=>{try{return JSON.parse(localStorage.getItem('sfl-log')||'[]')}catch(e){return[]}};
function logs(){const all=[...rows].sort((a,b)=>b.at-a.at),me=all.filter(r=>r.tech==cur?.id);$('logn').textContent=`${me.length} for this one, ${all.length} in all`;const ul=$('logs');ul.textContent='';
 for(const r of all){const l=byId[r.tech],li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('div'),s=document.createElement('small'),x=document.createElement('button');a.textContent=r.result;a.className=r.result=='Worked'?'ok':r.result=='Failed'?'bad':'warn';b.textContent=`${l?l.name:r.tech}${r.version?', '+r.version.toLowerCase():''}${r.note?'. '+r.note:''}`;s.textContent=`${new Date(r.at).toLocaleDateString()}  ${r.sizes||''}`;b.append(s);x.textContent='Remove';x.onclick=()=>del(r);li.append(a,b,x);ul.append(li)}}
function del(r){try{const n=rows.filter(q=>q.id!=r.id);localStorage.setItem('sfl-log',JSON.stringify(n));rows=n;logs()}catch(e){$('lmsg').textContent='Could not remove it. Try again.'}}
$('lf').onsubmit=e=>{e.preventDefault();const r={id:'t'+Date.now().toString(36),tech:cur.id,version:cur.vs[ver],result:$('lres').value,note:$('lnote').value.trim(),sizes:[...cur.ps.map(q=>`${q[1]} ${outv(q,param()[q[0]])}`),`layer ${E.h} mm`].join(', '),at:Date.now()};
 try{const n=[...rows,r];localStorage.setItem('sfl-log',JSON.stringify(n));rows=n;$('lnote').value='';$('lmsg').textContent='Saved in this browser.';logs()}catch(x){$('lmsg').textContent='Not saved. Your note is still here, try again.'}};
rows=local();
// ---- start
const route=()=>open(byId[location.hash.slice(1)]?location.hash.slice(1):'ledge');
addEventListener('hashchange',route);lims();route();new ResizeObserver(()=>{draw();if(sol)bar()}).observe($('gl'));setTimeout(thumbs,250);
if(!R3){const p=document.createElement('p');p.style.cssText='position:absolute;inset:80px 20px auto;margin:0';p.textContent='This browser could not start the 3D view. The checks, rules and parameters below still work.';$('gl').after(p)}
}
