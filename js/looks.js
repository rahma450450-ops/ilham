// Penentu penampilan: tubuh, kulit, rambut, seragam. Semua dari seed, jadi tiap siswa unik dan konsisten.
"use strict";
const SKINS=['#f6d3b8','#f0c5a3','#e8b48c','#dba277','#cc8f64','#b97b52','#a26a45','#8c5838'];
const HAIRS=[['#1d1a20','#100e13'],['#2a2024','#171114'],['#3a2620','#20140f'],['#533227','#2f1b14'],['#1b2238','#0f1424'],['#3b1f2e','#22101a'],['#6b4128','#40250f'],['#2d3142','#191c28']];
const HAIRS_WILD=[['#a8462c','#662414'],['#c79a4a','#7d5c24'],['#7f8ba0','#4a5467'],['#4a3a78','#2a2048'],['#8e3550','#571c30']];
const IRISES=['#7a4526','#9a5f2c','#5a3a28','#3a72ad','#4a9468','#96486e','#7f58bd','#c0842f','#358f99','#a33a3a'];
const HIJABS=[['#f4f1ea','#d8d3c8'],['#e9e4f0','#c9c2d6'],['#5d6474','#454b59'],['#d9b9b4','#bd9892'],['#8c9bb8','#6d7c99'],['#3a3f52','#292d3c'],['#c7d3c4','#a5b4a2']];
const BATIK=[['#2f4f86','#e9d9a8','#c98b3a'],['#7a2e2a','#f0d9a0','#d99a3a'],['#2e6a5b','#efe2b6','#d0a24a']];
const UNIFORM={ // seragam per hari
  osis:{shirt:'#f7f7f5',trim:'#fdfdfc',pants:'#7d8593',tie:'#5f6878',badge:'#c9a227',pattern:0,name:'Putih abu-abu'},
  batik:{shirt:'#2f4f86',trim:'#e9d9a8',pants:'#7d8593',tie:'#c98b3a',badge:'#c9a227',pattern:1,name:'Batik sekolah'},
  pramuka:{shirt:'#b98a55',trim:'#a97a46',pants:'#5b3a25',tie:'#c4302b',badge:'#f1ede2',pattern:0,name:'Pramuka'},
  olahraga:{shirt:'#2c6fb5',trim:'#f4f4f4',pants:'#23314f',tie:'#2c6fb5',badge:'#f4f4f4',pattern:3,name:'Olahraga'}};
const MALE_HAIR=['short','spiky','messy','sidepart','curtain','buzz','curly','mullet'],FEM_HAIR=['long','ponytail','bob','twintail','halfup','braids','hime','bun','shortf','wavy','sidepony'];
const TYPES={ // ciri tiap tipe siswa
  sangar:{label:'Sangar',style:['swag','cool','strong'],expr:'kesal',hm:['spiky','pompadour','mohawk','mullet','messy'],hf:['ponytail','shortf','wavy'],h:.03,wide:.10,color:'#e2574c'},
  baik:{label:'Baik',style:['normal','casual','happy'],expr:'senyum',hm:['short','sidepart','curtain'],hf:['halfup','long','braids','hijab'],h:0,wide:0,color:'#5bbf7a'},
  cantik:{label:'Cantik',style:['grace'],expr:'tenang',hm:['curtain','sidepart'],hf:['long','wavy','hime','halfup'],h:.02,wide:-.03,color:'#e58ab8'},
  licik:{label:'Licik',style:['sneak','cool'],expr:'licik',hm:['sidepart','curtain','messy'],hf:['bob','hime','sidepony'],h:0,wide:-.06,color:'#9a78d8'},
  imut:{label:'Imut',style:['bounce','happy'],expr:'imut',hm:['curly','messy'],hf:['twintail','bun','bob','braids'],h:-.07,wide:-.04,color:'#f2a65a'},
  komedi:{label:'Komedi',style:['teen','happy','bounce'],expr:'senang',hm:['curly','buzz','messy','spiky'],hf:['bun','twintail','shortf'],h:0,wide:.06,color:'#f0c93c'},
  kutubuku:{label:'Kutu buku',style:['casual','normal'],expr:'serius',hm:['short','sidepart'],hf:['braids','hijab','bob'],h:-.01,wide:-.05,color:'#5aa7d6'},
  atlet:{label:'Atlet',style:['cool','strong','normal'],expr:'senyum',hm:['buzz','spiky','short'],hf:['ponytail','shortf'],h:.05,wide:.06,color:'#4fc3b0'},
  pendiam:{label:'Pendiam',style:['sad','casual'],expr:'netral',hm:['curtain','messy'],hf:['long','hime','hijab'],h:0,wide:-.03,color:'#9aa6b5'}};
function makeLook(seed,o={}){
  const r=RNG(seed),F=!!o.female,T=TYPES[o.type]||TYPES.baik;let hair=o.hair||(F?(r.chance(.24)&&o.type!=='sangar'&&o.type!=='cantik'?'hijab':r.pick(T.hf.concat(r.chance(.25)?FEM_HAIR:[]))):r.pick(T.hm.concat(r.chance(.3)?MALE_HAIR:[])));
  const hj=hair==='hijab',wild=o.type==='sangar'&&!hj&&r.chance(.45)||o.wild,hc=hj?r.pick(HIJABS):wild?r.pick(HAIRS_WILD):r.pick(HAIRS);
  const w=1+(T.wide||0)+r.range(-.06,.07)+(o.fat||0),si=o.skin!=null?o.skin:clamp(Math.round(r.range(-.4,5)+(o.type==='atlet'?1:0)-(F?.8:0)),0,7);
  const body=F?{sh:.134*(1+(w-1)*.4),chest:.87*w,waist:.84*w,hip:.99*(1+(w-1)*.7),hipw:.94,belly:Math.max(0,w-1.08)*.20,arm:.92*w,leg:1.0*(1+(w-1)*.8),neck:1,head:r.range(1.27,1.34),jaw:r.range(.86,.95)}
    :{sh:.150*(1+(w-1)*.55),chest:.95*w,waist:.95*w,hip:.93*(1+(w-1)*.6),hipw:.95,belly:Math.max(0,w-1.08)*.32,arm:1.0*w,leg:1.0*(1+(w-1)*.7),neck:1*w,head:r.range(1.19,1.26),jaw:r.range(.96,1.08)};
  Object.assign(body,o.body||{});
  const u=UNIFORM.osis,longS=hj||(!F&&r.chance(.18));
  const c={seed,female:F,type:o.type||'baik',height:o.height||clamp((F?1.56:1.67)+(T.h||0)+r.range(-.055,.06)+(o.grade||0)*.012,1.42,1.84),body,hair,style:o.style||r.pick(T.style),
    eyeStyle:F?(o.type==='sangar'||o.type==='licik'?1:o.type==='cantik'?r.pick([0,2]):r.pick([0,0,2])):(o.type==='imut'?0:r.pick([1,1,2])),irisStyle:r.int(0,3),eyeX:.0375+r.range(-.0014,.0016),eyeY:(F?-.014:-.010)+r.range(-.003,.003),eyeSize:F?r.range(.071,.079):r.range(.059,.065),irisSize:F?1:.93,
    browY:F?.0245:.0225,browT:F?.0017:.0029+(o.type==='sangar'?.0008:0),browA:o.type==='sangar'?-.16:o.type==='licik'?-.10:.02,blushAdd:o.type==='imut'?.12:0,
    colors:{skin:SKINS[si],hair:hc[0],hairDark:hc[1],shirt:u.shirt,trim:u.trim,pants:u.pants,tie:u.tie,shoe:r.chance(.8)?'#1f1f25':'#e9e6e0',sock:'#f4f4f2',iris:r.pick(IRISES),bag:r.pick(['#29406b','#7a2f3a','#2f5b4a','#3a3a46','#b0672f','#5b4a7a','#d08aa0']),ribbon:r.pick(['#d8465f','#3f7fd0','#e8b53a','#58b58a','#8d6bd0','#f0f0f0'])},
    outfit:{tie:!hj,skirt:F?(hj||r.chance(.35)?'long':'short'):null,sleeve:longS?'long':'short',sockH:r.pick([.22,.30,.38]),untuck:!F&&(o.type==='sangar'||o.type==='komedi'&&r.chance(.5)||r.chance(.08)),slim:r.chance(.4)},
    glasses:o.glasses!=null?o.glasses:(o.type==='kutubuku'?r.pick([1,2]):r.chance(.10)?r.pick([1,2]):0),watch:r.chance(.35),clip:F&&!hj&&r.chance(.4)?r.pick([1,-1]):0,plaster:o.type==='sangar'&&r.chance(.5)?r.pick([1,-1]):0,headband:o.type==='atlet'&&r.chance(.3)&&!hj,hunch:o.type==='licik'?.10:o.type==='pendiam'?.08:0,chestOut:o.type==='sangar'||o.type==='atlet'?.05:0,...(o.cfg||{})};
  if(o.type==='sangar'&&!F){c.outfit.tie=r.chance(.3);if(r.chance(.35)||o.jacket)c.outfit.jacket=true;c.colors.ribbon=r.pick(['#23232b','#5a1f26','#26364f'])}
  if(o.outfit)Object.assign(c.outfit,o.outfit);if(o.colors)Object.assign(c.colors,o.colors);return c}
