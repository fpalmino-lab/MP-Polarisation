const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1366,height:680}});const err=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()=='error'&&err.push(m.text()));
await p.goto('file:///home/user/w/tp-polarisation-ordinateur.html');await p.waitForTimeout(500);
const T=f=>p.evaluate(f), ck=(n,v)=>console.log(v?'ok ':'KO ',n);
const set=async(k,v)=>{await p.fill('#ang-'+k,String(v));};
const st=()=>T(()=>({f:TP.tp.faites,I:TP.tp.I,rep:TP.tp.repondu,n:TP.tp.n,pts:TP.tp.points.length,msg:TP.tp.msg}));
// 1
for(let i=0;i<18;i++)await p.click('#pas-P10');
for(const a of [0,30,60,90,120,150,175]){await set('P',a);await p.click('#btn-relever')}
let s=await st();ck('1 consignes '+JSON.stringify(s),s.f==2);
await p.screenshot({path:'s1.png'});
await p.click('#rep-'+await T(()=>TP.tp.bonne()));s=await st();ck('1 '+s.msg,s.rep);
await p.click('#btn-partie');
// 2
await set('A',0);await p.click('#btn-relever');await set('A',90);ck('Malus extinction',(await st()).I<1e-9);
await set('A',60);ck('Malus 60',Math.abs((await st()).I-.25)<1e-9);
for(const a of [15,30,45,60,90,120,150])
 {await set('A',a);await p.click('#btn-relever')}
await p.click('#btn-courbe');s=await st();ck('2 consignes '+s.f,s.f==4);await p.screenshot({path:'s2.png'});
await p.click('#rep-0');ck('mauvaise rep',!(await st()).rep);await p.click('#rep-1');await p.click('#btn-partie');
// 3
await set('A',90);await p.screenshot({path:'s3a.png'});
for(const k of ['L2','L4']){ if(k=='L4')await p.click('#ret-L2');await p.click('#pose-'+k);const d=await T(`TP.tp.deca.${k}`);
 for(const a of [(180-d+180)%180,(270-d+180)%180]){await set(k,a);ck(k+' neutre I='+(await st()).I,(await st()).I<1e-9);await p.keyboard.press('Enter');await p.keyboard.press('e')}}
s=await st();ck('3 consignes '+s.f+' pts '+s.pts,s.f==4);await p.click('#rep-1');await p.screenshot({path:'s3.png'});await p.click('#btn-partie');
// 4
await set('A',90);for(const a of [20,35,50]){await set('L2',a);await set('A',90+2*a);await p.click('#btn-relever')}
s=await st();ck('4 consignes '+s.f,s.f==4);await p.screenshot({path:'s4.png'});await p.click('#rep-2');await p.click('#btn-partie');
// 5
await set('A',90);for(const l of [30,45]){await set('L4',l);for(const a of [0,40,80,120,160]){await set('A',a);await p.click('#btn-relever')}}
s=await st();ck('5 consignes '+s.f,s.f==3);await p.screenshot({path:'s5.png'});await p.click('#rep-2');
await p.reload();await p.waitForTimeout(400);s=await st();ck('reprise',s.n==4&&s.pts==10&&s.rep);
await p.click('#btn-partie');
// jeu : aide vérifiée numériquement
const g=await T(()=>{const P=TP.POLA,m=(a)=>{a=P.mod(a,180);return a>90?a-180:a};let bad=0,n=0;for(const s of[1,-1])for(const chi of[15,20,25,30])for(let psi=0;psi<180;psi+=5){const l=P.chaine(P.source(2,1,psi,s*chi),[{type:'L4',angle:psi}]);const d=P.decrire(l[1]);n++;const e=m(d.psi-psi);if(d.type!='rect'||(s>0?!(e<0&&e>-45):!(e>0&&e<45)))bad++}return[n,bad]});ck('aide sens '+g,g[1]==0);
await p.click('#niv-2');await p.click('#pose-L4');await p.click('#btn-aide');await p.screenshot({path:'s6a.png',fullPage:true});await p.click('#btn-aide');
for(let i=0;i<12;i++){const r=await T(()=>TP.tp.src);await p.click('#type-'+r.type);if(['rect','ell','part'].includes(r.type))await p.fill('#rep-angle',String(r.psi));if(['circ','ell'].includes(r.type))await p.click(r.sens>0?'#sens-g':'#sens-d');await p.click('#btn-valider');if(i<11)await p.click('#btn-suivante')}
ck('jeu '+await T(()=>TP.tp.score+'/'+TP.tp.sur+' '+TP.tp.msg),await T(()=>TP.tp.score==TP.tp.sur));await p.screenshot({path:'s6.png',fullPage:true});
await p.click('#btn-bilan',{timeout:2000}).catch(()=>{});await p.fill('#nom','Groupe <A>');await p.waitForTimeout(200);
console.log((await p.innerText('#question')),'\n',(await T(()=>[...document.querySelectorAll('article .tete')].map(x=>x.innerText.replace(/\n/g,' | ')).join('\n'))));
await p.screenshot({path:'b.png',fullPage:true});await p.context().grantPermissions(['clipboard-read','clipboard-write']);await p.click('#btn-copier-bilan');await p.waitForTimeout(100);console.log((await p.evaluate(()=>navigator.clipboard.readText())).slice(0,700));
await p.reload();await p.waitForTimeout(300);ck('bilan après rechargement',await T(()=>document.getElementById('nom').value=='Groupe <A>'&&document.querySelectorAll('#b-corps table').length==6));
await p.setViewportSize({width:375,height:800});await p.waitForTimeout(200);ck('bilan étroit',await T(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:'bs.png',fullPage:true});await p.setViewportSize({width:1366,height:680});
// refaire une partie sans la finir garde l'ancien résultat
await p.click('#nav-1');await p.click('#btn-relever');ck('résultat gardé',await T(()=>TP.tp.bilan.parties[1].fini));
await p.click('#nav-6');await p.click('#btn-nouveau');ck('confirmation',await T(()=>TP.tp.n==6));await p.click('#btn-nouveau');ck('nouvel étudiant',await T(()=>TP.tp.n==0&&!Object.keys(TP.tp.bilan.parties).length&&document.getElementById('nom').value==''));
// souris : cadran et banc
await p.click('#nav-1');let q=await p.locator('#cad-A').boundingBox(),cx=q.x+q.width/2,cy=q.y+q.height/2,R=q.width*.4;
const pt=a=>[cx-R*Math.sin(a*Math.PI/180),cy-R*Math.cos(a*Math.PI/180)];
await p.mouse.move(...pt(30));await p.mouse.down();for(let a=30;a<=75;a+=5)await p.mouse.move(...pt(a));await p.mouse.up();ck('glisser cadran '+await T(()=>TP.tp.angles.A),Math.abs(await T(()=>TP.tp.angles.A)-75)<=1);
const bb=await p.locator('#banc').boundingBox();const bp=a=>T(`(()=>{const a=${a}*Math.PI/180;return TP.banc.p(.52,.165*Math.cos(a),.165*Math.sin(a))})()`);
const mv=async a=>{const z=await bp(a);await p.mouse.move(bb.x+z[0],bb.y+z[1])};
await mv(75);await p.mouse.down();for(let a=75;a<=120;a+=5)await mv(a);await p.mouse.up();ck('glisser banc '+await T(()=>TP.tp.angles.A),Math.abs(await T(()=>TP.tp.angles.A)-120)<=1);
await p.focus('#cad-A');await p.keyboard.press('ArrowUp');ck('clavier',await T(()=>TP.tp.angles.A)>=120);
for(const [w,h,n] of [[700,900,'m'],[375,800,'s'],[1000,700,'t']])for(const i of [1,4]){await p.setViewportSize({width:w,height:h});await p.click('#nav-'+i);await p.waitForTimeout(150);ck(n+' débordement',await T(()=>document.documentElement.scrollWidth<=innerWidth));if(i==4)await p.screenshot({path:n+'.png',fullPage:true})}
await p.setViewportSize({width:1366,height:680});await p.emulateMedia({colorScheme:'dark'});await p.waitForTimeout(150);await p.screenshot({path:'dark.png'});
console.log('erreurs',err);await b.close()})().catch(e=>{console.log(e);process.exit(1)})
