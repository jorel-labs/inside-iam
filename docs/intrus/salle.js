// La salle à distance. Chaque téléphone garde la même liste d'événements, triée de la même façon, et en recalcule la partie.
// Les événements sont chiffrés ici avec une clé qui reste après le # du lien, puis signés : les relais Nostr publics
// ne voient que du texte illisible. On écrit sur plusieurs relais à la fois : un seul suffit pour jouer.
var SALLE=(()=>{
const RELAIS=window.RELAIS_TEST||['wss://relay.damus.io','wss://nos.lol','wss://relay.primal.net','wss://relay.snort.social','wss://relay.nostr.net'],GENRE=7368,H12=43200,sec=()=>Math.floor(Date.now()/1000),MEM='intrus-salle',ICI=()=>location.href.split('#')[0];
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),oct=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt());
let A=null,R,cle,sujet,prises=[],vus,file,sale,liste,mes,attend,lu,sig='',vois=false;
const mem=()=>{try{const x=JSON.parse(localStorage.getItem(MEM));return x&&Date.now()-x.t<11*36e5?x:null}catch{return null}},range=x=>{try{x?localStorage.setItem(MEM,JSON.stringify(x)):localStorage.removeItem(MEM)}catch{}};
// ---------- les règles : un état, une suite d'événements ----------
const neuf=()=>({j:[],hote:null,ph:'salle',p:null,fil:[],vus:[],niv:1,n:0});
const jo=id=>R.j.find(x=>x.id===id),pj=id=>R.p&&R.p.j.find(x=>x.id===id),vivs=()=>R.p.j.filter(x=>!x.out),dit=(x,k='s')=>R.fil.push({k,x}),
 enjeu=()=>['ind','disc','vote','devine'].includes(R.ph),tour=()=>R.ph==='ind'?R.p.o[R.p.t]:null;
function indices(){const p=R.p;p.t=0;p.o=p.ordre.filter(i=>!pj(i).out);R.ph='ind';p.v={}}
function apres(){const v=vivs(),em=v.filter(x=>x.r==='e').length;if(em===v.length)return fin('e');if(em<=1)return fin('i');R.p.tour++;indices();dit('Tour '+R.p.tour+'. Un nouvel indice chacun.','t')}
function fin(g){const p=R.p;R.ph='fin';p.fin=g;p.g=p.j.filter(x=>g==='e'?x.r==='e':g==='v'?x.r==='v':x.r!=='e'&&(!x.out||x.r==='i'&&p.j.some(y=>y.r==='i'&&!y.out))).map(x=>x.id);p.g.forEach(i=>{const x=jo(i);if(x)x.pts+={e:2,i:5,v:4}[pj(i).r]});dit({e:'Les employés gagnent !',i:'Les imposteurs gagnent !',v:'Le visiteur gagne !'}[g],'t')}
function sort(x,mot){x.out=true;dit(`${x.nom} ${mot}. C’était ${{e:'un employé',i:'l’intrus',v:'le visiteur sans badge'}[x.r]}.`,'r')}
function compter(){const c={};Object.values(R.p.v).forEach(i=>c[i]=(c[i]||0)+1);const m=Math.max(0,...Object.values(c)),k=Object.keys(c).filter(i=>c[i]===m);dit(vivs().filter(x=>R.p.v[x.id]).map(x=>x.nom+' a voté '+pj(R.p.v[x.id]).nom).join(', ')+'.');
 if(k.length!==1){dit('Égalité : personne ne sort.','r');return apres()}const x=pj(k[0]);sort(x,'sort');if(x.r==='v'){R.ph='devine';R.p.dv=x.id;dit(x.nom+' a une dernière chance : deviner le mot des employés.')}else apres()}
function suivre(){const p=R.p;while(R.ph==='ind'&&(p.t>=p.o.length||pj(p.o[p.t]).out)){if(p.t>=p.o.length){R.ph='disc';dit('Tout le monde a parlé. Discutez !','t')}else p.t++}if(R.ph==='vote'&&vivs().every(x=>p.v[x.id]))compter()}
function part(id,mot){const x=pj(id);if(x&&!x.out&&enjeu()){Object.keys(R.p.v||{}).forEach(k=>{if(k===id||R.p.v[k]===id)delete R.p.v[k]});sort(x,mot);const v=vivs(),em=v.filter(y=>y.r==='e').length;if(em===v.length)return fin('e');if(em<=1)return fin('i');suivre()}else if(R.ph==='devine'&&R.p.dv===id)apres()}
const EV={
join(d,m){const n=String(m.nom||'').trim().slice(0,14);if(!n)return;const x=jo(d);if(x)return;if(R.j.length>=10)return;let u=n;while(R.j.some(y=>y.nom.toLowerCase()===u.toLowerCase()))u+=' bis';R.j.push({id:d,nom:u,pts:0,i:[...Array(10).keys()].find(k=>!R.j.some(y=>y.i===k))});if(!R.hote)R.hote=d;dit(u+' est dans la salle.')},
quitte(d){const x=jo(d);if(!x)return;dit(x.nom+' a quitté la salle.');R.j=R.j.filter(y=>y!==x);if(R.hote===d&&R.j.length){R.hote=R.j[0].id;dit(R.j[0].nom+' organise maintenant la partie.')}part(d,'est parti')},
retire(d,m){if(d!==R.hote||m.v===d||!jo(m.v))return;const x=jo(m.v);dit(x.nom+' a été retiré de la salle.');R.j=R.j.filter(y=>y!==x);part(m.v,'est parti')},
main(d){if(d!==R.hote&&jo(d)){R.hote=d;dit(jo(d).nom+' organise maintenant la partie.')}},
donne(d,m){if(d!==R.hote||enjeu()||!MOTS[m.w]||!Array.isArray(m.j)||m.j.length<3||!m.j.every(([i])=>jo(i)))return;const w=MOTS[m.w],s=m.s?1:0;R.n++;R.vus.push(m.w);R.niv=w[0];R.p={A:w[1+s],B:w[2-s],d:w[3],tour:1,v:{},j:m.j.map(([i,r])=>({id:i,nom:jo(i).nom,i:jo(i).i,r})),ordre:m.o};indices();dit(`Partie ${R.n}. Regardez votre mot, puis donnez un indice chacun votre tour.`,'t')},
ind(d,m){if(tour()!==d)return;const x=String(m.x||'').trim().slice(0,60);if(!x)return;R.fil.push({k:'i',d,nom:jo(d).nom,i:jo(d).i,x});R.p.t++;suivre()},
saute(d){if(d!==R.hote)return;if(R.ph==='ind'){dit(pj(tour()).nom+' passe son tour.');R.p.t++;suivre()}else if(R.ph==='devine')apres()},
chat(d,m){const j=jo(d),x=String(m.x||'').trim().slice(0,300);if(!j||!x||enjeu()&&(!pj(d)||pj(d).out))return;R.fil.push({k:'c',d,nom:j.nom,i:j.i,x})},
avote(d){if(d===R.hote&&(R.ph==='disc'||R.ph==='ind')){R.ph='vote';R.p.v={};dit('On vote : qui doit sortir ?','t')}},
vote(d,m){const a=pj(d),b=pj(m.v);if(R.ph!=='vote'||!a||a.out||!b||b.out||a===b)return;R.p.v[d]=m.v;suivre()},
clore(d){if(d===R.hote&&R.ph==='vote')compter()},
devine(d,m){if(R.ph!=='devine'||R.p.dv!==d)return;const x=String(m.x||'').trim().slice(0,40);if(!x)return;dit(`${pj(d).nom} propose : « ${x} ».`);if(pareil(x,R.p.A,R.p.B))return fin('v');dit('Ce n’est pas ça.','r');apres()}};
// ---------- le relais ----------
async function ouvre(k){cle=await crypto.subtle.importKey('raw',oct(k),'AES-GCM',false,['encrypt','decrypt']);sujet='intrus-'+b64(new Uint8Array(await crypto.subtle.digest('SHA-256',oct(k)))).slice(0,32)}
const info=x=>{const y=$('#etat');if(y)y.textContent=x},ouverte=()=>prises.some(p=>p.w?.readyState===1);
async function envoie(t,x={}){const ici=A,iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},cle,new TextEncoder().encode(JSON.stringify({t,c:1+liste.reduce((m,y)=>Math.max(m,y.v.c),0),...x})))),u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);
 const s=sec(),ev=SIGNE.signe(A.sk,{kind:GENRE,created_at:s,tags:[['x',sujet],['expiration',String(s+H12)]],content:b64(u)});mes.push(ev);
 const bon=await new Promise(f=>{let non=0;attend.set(ev.id,ok=>{if(ok)f(true);else if(++non>=RELAIS.length)f(false)});setTimeout(()=>f(false),8e3);prises.forEach(p=>p.dis(['EVENT',ev]))});
 if(A!==ici)return false;attend.delete(ev.id);if(bon){info('');recu(ev);return true}mes=mes.filter(y=>y!==ev);info('Pas de réseau. Ton message n’est pas parti.');return false}
function prise(url){const p={w:null,essai:0,mort:false,dis(x){if(p.w?.readyState===1)p.w.send(JSON.stringify(x))},
 va(){if(p.mort)return;clearTimeout(p.h);const w=p.w=new WebSocket(url);let lot=0,vieux=0,neufs=0,pages=false;const demande=jusque=>{lot=0;neufs=0;vieux=sec();p.dis(['REQ','s',{kinds:[GENRE],'#x':[sujet],since:sec()-H12,...(jusque?{until:jusque}:{}),limit:500}])};
  w.onopen=()=>{p.essai=0;demande();if(lu)info('');mes.filter(y=>y.created_at>sec()-120).forEach(y=>p.dis(['EVENT',y]))};
  w.onmessage=m=>{let d;try{d=JSON.parse(m.data)}catch{return}if(d[0]==='EVENT'&&d[2]){lot++;if(!vus.has(d[2].id))neufs++;vieux=Math.min(vieux,d[2].created_at);recu(d[2])}
   else if(d[0]==='OK')attend.get(d[1])?.(d[2]===true||/^duplicate/.test(d[3]||''));
   else if(d[0]==='EOSE'){if(d[1]==='s'){if(lot>=90&&neufs){pages=true;return demande(vieux)}if(pages){p.dis(['CLOSE','s']);p.dis(['REQ','d',{kinds:[GENRE],'#x':[sujet],since:sec()-600}])}}file=file.then(()=>{if(!lu){lu=true;info('');peint()}})}};
  w.onclose=()=>{if(p.w!==w||p.mort)return;if(lu&&!ouverte())info('Connexion perdue. Je réessaie…');p.h=setTimeout(p.va,Math.min(2e4,1500*2**p.essai++))}},
 fin(){p.mort=true;clearTimeout(p.h);try{p.w?.close()}catch{}}};return p}
const ferme2=()=>{prises.forEach(p=>p.fin());prises=[]},ecoute=()=>{ferme2();prises=RELAIS.map(prise);prises.forEach(p=>p.va())};
// l'ordre est le même partout : l'horloge du groupe d'abord, puis l'heure, puis l'identifiant
const avant=(a,b)=>a.v.c-b.v.c||a.s-b.s||(a.id<b.id?-1:1);
function recu(ev){const ici=A;if(!A||vus.has(ev.id)||ev.kind!==GENRE)return;vus.add(ev.id);file=file.then(async()=>{const u=oct(ev.content),v=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},cle,u.slice(12))));if(A!==ici||!Object.hasOwn(EV,v.t)||!Number.isSafeInteger(v.c))return;liste.push({v,d:ev.pubkey.slice(0,16),s:ev.created_at,id:ev.id});clearTimeout(sale);sale=setTimeout(refait,30)}).catch(()=>{})}
function refait(){if(!A)return;const n=R.n,mien=tour()===A.id;liste.sort(avant);R=neuf();for(const y of liste)try{EV[y.v.t](y.d,y.v)}catch{}if(R.n!==n)vois=false;if(lu&&!mien&&tour()===A.id)navigator.vibrate?.(200);peint()}
let parti=0;document.addEventListener('visibilitychange',()=>{if(!A||!sujet)return;if(document.hidden){parti=Date.now();if(vois){vois=false;peint()}}else if(Date.now()-parti>2e4||!ouverte())ecoute()});addEventListener('online',()=>{if(A&&sujet)ecoute()});
// ---------- l'écran ----------
// quand le clavier s'ouvre, la salle se réduit à la partie visible
const vv=window.visualViewport,haut=()=>{if(!vv||vv.scale>1.05)return;document.documentElement.style.setProperty('--h',vv.height+'px');if(A?.pret){scrollTo(0,0);const f=$('#fil');if(f)f.scrollTop=f.scrollHeight}};vv?.addEventListener('resize',haut);
const moi=()=>jo(A.id),lien=()=>ICI()+'#s='+A.cle,av=(i,k)=>tete(i,k);
async function entre(k,sk){sk=sk||SIGNE.neuve();A={cle:k,sk,id:SIGNE.publique(sk).slice(0,16),pret:false};R=neuf();vus=new Set;file=Promise.resolve();liste=[];mes=[];attend=new Map;lu=false;sujet=null;sig='';vois=false;history.replaceState(null,'','#s='+k);dessine();try{await ouvre(k)}catch{A.faux=true;return dessine()}ecoute()}
function cadre(){m.innerHTML=`<div class="sa"><div class="sh"><div id="mot"></div><button data-s="menu" id="bm" aria-expanded="false" aria-controls="menu">Options</button></div><div id="menu" hidden></div><div id="gens"></div><div id="fil" role="log" aria-live="polite" tabindex="0" aria-label="Discussion"></div><p id="etat" role="status"></p><div id="act"></div><form id="fo"><label class="sr" for="tx">Ton message</label><input id="tx" autocomplete="off" enterkeyhint="send"><button class="en" aria-label="Envoyer">Envoyer</button></form></div>`;$('#fo').onsubmit=async x=>{x.preventDefault();const y=$('#tx'),v=y.value.trim();if(!v||y.dataset.att)return;const t=R.ph==='devine'&&R.p.dv===A.id?'devine':tour()===A.id?'ind':'chat';
  if(t==='ind'&&R.p&&contient(v,monMot()))return info('Ne dis pas ton mot ! Trouve un autre indice.');y.dataset.att=1;if(await envoie(t,{x:v}))y.value='';delete y.dataset.att}}
const monMot=()=>{const x=pj(A.id);return x?x.r==='e'?R.p.A:x.r==='i'?R.p.B:'':''},contient=(v,w)=>{const a=plat(v),b=plat(w);return b.length>2&&a.includes(b)};
function dessine(){document.body.className=A&&A.pret?'salle':'joueurs';$('#quit').hidden=!!(A&&A.pret);if(A.faux){m.innerHTML='<h1>Ce lien est incomplet</h1><p>Demande qu’on te le renvoie, et touche-le sans le recopier à la main.</p><button class="b" data-s="dehors">Ouvrir le jeu</button>';return}
 if(!A.pret){const plein=R.j.length>=10;m.innerHTML=`<h1>${A.cree?'Ta salle':'Une salle t’attend'}</h1><p id="qui"></p><label class="la" for="nom">Ton prénom ou un surnom</label><input id="nom" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${e(mem()?.nom||S.noms[0]||'')}"><div class="bas"><button class="b" data-s="entrer">${A.cree?'Créer la salle':'Entrer dans la salle'}</button></div><p id="etat" role="status"></p><p class="pt">Pas de compte. Les messages sont chiffrés sur ton téléphone. Ils passent par des relais publics qui ne peuvent pas les lire, et le jeu leur demande de les effacer après 12 heures.</p>`;qui();return}
 cadre();sig='';A.fil=null;peint()}
const qui=()=>{const q=$('#qui');if(q)q.textContent=A.cree?'Tu recevras un lien à envoyer à tes amis.':!lu?'Connexion à la salle…':R.j.length?'Déjà là : '+R.j.map(x=>x.nom).join(', ')+'.':'Il n’y a personne ici. La salle a peut-être plus de 12 heures : crée-en une nouvelle.'};
function peint(){if(!A)return;if(A.pret&&!moi()){range(null);return dehors()}if(!A.pret){if(!moi())return qui();A.pret=true;range({cle:A.cle,sk:A.sk,nom:moi().nom,t:Date.now()});return dessine()}
 const p=R.p,h=R.hote===A.id,x=pj(A.id),vivant=x&&!x.out,jeu=enjeu(),t=tour();
 $('#mot').innerHTML=!jeu?`<b>${R.ph==='fin'?'Partie terminée':'La salle'}</b>`:!x?'<b>Tu joueras à la prochaine partie</b>':vois?`<button data-s="cache" class="mo">${x.r==='v'?'<b>Pas de badge : tu n’as pas de mot</b>':`<b>${e(monMot())}</b>`}<span>Cacher</span></button>`:'<button data-s="voir" class="mo"><b>Mon mot secret</b><span>Voir</span></button>';
 const g=jeu?p.j:R.j;$('#gens').innerHTML=g.map(y=>{const z=jeu&&y.out;return `<div class="${z?'ou':''}${t===y.id||R.ph==='devine'&&p.dv===y.id?' la':''}">${av(y.i,z?'sad':'smile')}<span>${e(y.nom)}${y.id===A.id?' (toi)':''}</span><small>${z?'sorti':R.ph==='vote'?p.v[y.id]?'a voté':'réfléchit':t===y.id?'parle':!jeu?(jo(y.id)?.pts||0)+' pt'+((jo(y.id)?.pts||0)>1?'s':''):''}</small></div>`}).join('');
 const f=$('#fil'),bas=f.scrollHeight-f.scrollTop-f.clientHeight<80,n=f.childElementCount;const cl=R.fil.map(y=>y.k+(y.d||'')+y.x);let q=0;while(q<n&&q<cl.length&&A.fil?.[q]===cl[q])q++;while(f.childElementCount>q)f.lastChild.remove();A.fil=cl;const neufs=R.fil.length>q;R.fil.slice(q).forEach(y=>f.insertAdjacentHTML('beforeend',y.d?`<div class="me ${y.d===A.id?'mi':''} ${y.k==='i'?'in':''}">${av(y.i)}<p><b>${e(y.nom)}${y.k==='i'?', indice':''}</b>${e(y.x)}</p></div>`:`<p class="sy ${y.k}">${e(y.x)}</p>`));if(neufs&&(bas||R.fil.at(-1)?.d===A.id))f.scrollTop=f.scrollHeight;
 let a='';const nomt=i=>e(pj(i)?.nom||'');
 if(R.ph==='salle'||R.ph==='fin'){if(R.ph==='fin')a+=`<div class="du"><div><p>Employés</p><b>${e(p.A)}</b></div><div><p>Intrus</p><b>${e(p.B)}</b></div></div><details><summary>Quelle est la différence ?</summary><p>${e(p.d)}</p></details>`;
  if(R.ph==='salle')a+=`<button class="b ${h&&R.j.length>2?'c':''}" data-s="inviter">Inviter des amis</button>`;
  a+=h?`<div class="ch" role="group" aria-label="Niveau des mots">${['Pour tous','IAM','Expert'].map((y,i)=>`<button data-s="niv" data-v="${i+1}" aria-pressed="${(A.niv||R.niv)===i+1}">${y}</button>`).join('')}</div>${R.j.length>2?`<button class="b" data-s="lancer">${R.n?'Partie suivante':'Lancer la partie'}</button>`:`<p class="pt">Il faut 3 joueurs pour commencer. Vous êtes ${R.j.length}.</p>`}`:`<p class="pt">${e(jo(R.hote)?.nom||'')} lancera la partie.</p>`}
 else if(R.ph==='ind')a=t===A.id?'<p class="to">À toi ! Donne un indice sur ton mot, sans le dire.</p>':`<p class="pt">${nomt(t)} cherche son indice.</p>`;
 else if(R.ph==='disc')a=h?'<button class="b" data-s="avote">Passer au vote</button>':`<p class="pt">Qui n’a pas le même mot ? ${e(jo(R.hote)?.nom||'')} ouvrira le vote.</p>`;
 else if(R.ph==='vote')a=vivant?`<div class="vs" role="group" aria-label="Qui doit sortir ?">${vivs().filter(y=>y.id!==A.id).map(y=>`<button data-s="vote" data-v="${y.id}" aria-pressed="${p.v[A.id]===y.id}">${av(y.i)}${e(y.nom)}</button>`).join('')}</div><p class="pt">${p.v[A.id]?'Tu peux encore changer d’avis.':'Touche la personne qui doit sortir.'}</p>`:'<p class="pt">Le vote est en cours.</p>';
 else if(R.ph==='devine')a=p.dv===A.id?'<p class="to">Dernière chance : écris le mot des employés.</p>':`<p class="pt">${nomt(p.dv)} essaie de deviner le mot.</p>`;
 if(a!==sig){sig=a;const o=$('#act details')?.open;$('#act').innerHTML=a;if(o&&$('#act details'))$('#act details').open=true;if(bas)f.scrollTop=f.scrollHeight}
 const muet=jeu&&!vivant&&!(R.ph==='devine'&&p.dv===A.id),tx=$('#tx');$('#fo').hidden=muet;tx.maxLength=t===A.id?60:300;tx.placeholder=R.ph==='devine'&&p.dv===A.id?'Le mot des employés':t===A.id?'Ton indice':'Écris au groupe';$('#fo').classList.toggle('ton',t===A.id||R.ph==='devine'&&p.dv===A.id);
 if(!$('#menu').hidden)menu()}
function menu(){const h=R.hote===A.id;$('#menu').innerHTML=`<button data-s="inviter">Inviter des amis</button>${h&&(R.ph==='ind'||R.ph==='devine')?`<button data-s="saute">Passer le tour de ${e(pj(R.ph==='ind'?tour():R.p.dv).nom)}</button>`:''}${h&&R.ph==='ind'?'<button data-s="avote">Voter maintenant</button>':''}${h&&R.ph==='vote'?'<button data-s="clore">Clore le vote sans attendre</button>':''}${h?R.j.filter(y=>y.id!==A.id).map(y=>`<button data-s="retire" data-v="${y.id}">Retirer ${e(y.nom)}</button>`).join(''):'<button data-s="main">Organiser à la place de '+e(jo(R.hote)?.nom||'')+'</button>'}<button data-s="quitte">Quitter la salle</button>`}
const ferme=()=>{const y=$('#menu');if(y){y.hidden=true;y.innerHTML='';$('#bm').setAttribute('aria-expanded','false')}},une=async(b,f)=>{if(b.disabled)return;b.disabled=true;try{await f()}finally{b.disabled=false}};
function dehors(){A=null;ferme2();history.replaceState(null,'',location.pathname);va('accueil')}
const CL={
creer(){entre(b64(crypto.getRandomValues(new Uint8Array(16))));A.cree=true;dessine();compte('intrus-salle','salle L’Intrus créée')},
revenir(){const x=mem();if(x)entre(x.cle,x.sk)},dehors,
async entrer(b){const n=$('#nom').value.trim();if(!n)return $('#nom').focus();if(!A.cree&&!lu)return info('Attends une seconde, je me connecte à la salle.');if(!A.cree&&R.j.length>=10)return info('La salle est pleine : 10 joueurs au plus.');await envoie('join',{nom:n})},
async inviter(){ferme();const x={text:'Viens jouer à L’Intrus avec moi : '+lien()};if(navigator.share){try{await navigator.share(x)}catch{}}else try{await navigator.clipboard.writeText(x.text);info('Invitation copiée. Colle-la dans votre groupe.')}catch{prompt('Copie ce lien :',lien())}},
voir(){vois=true;peint()},cache(){vois=false;peint()},menu(){const y=$('#menu');y.hidden=!y.hidden;$('#bm').setAttribute('aria-expanded',!y.hidden);if(!y.hidden)menu()},
niv(b){A.niv=+b.dataset.v;peint()},
async lancer(){const niv=A.niv||R.niv,q=MOTS.map((x,i)=>i).filter(i=>MOTS[i][0]===niv),nv=q.filter(i=>!R.vus.includes(i)),l=nv.length?nv:q,ids=R.j.map(x=>x.id),n=ids.length,max=Math.floor((n-1)/2),i=Math.min(n<7?1:n<9?2:3,max),v=n>4&&i<max?1:0,ro=mel([...Array(i).fill('i'),...Array(v).fill('v'),...Array(n-i-v).fill('e')]),j=ids.map((x,k)=>[x,ro[k]]);let o=mel(ids);while(j.find(x=>x[0]===o[0])[1]==='v')o=mel(ids);await envoie('donne',{w:l[al(l.length)],s:al(2),j,o})},
avote:()=>envoie('avote'),clore:()=>envoie('clore'),saute:()=>envoie('saute'),main:()=>envoie('main'),vote:b=>envoie('vote',{v:b.dataset.v}),
async retire(b){await envoie('retire',{v:b.dataset.v})},
async quitte(){if(!await envoie('quitte'))return;range(null);dehors()}};
document.addEventListener('click',x=>{const b=x.target.closest('[data-s]');if(!b){if(A&&!x.target.closest('#menu'))ferme();return}const k=b.dataset.s;if(['avote','clore','saute','main','retire'].includes(k))ferme();une(b,()=>CL[k](b))});
document.addEventListener('keydown',x=>{if(x.key==='Enter'&&x.target.id==='nom')$('[data-s=entrer]').click();if(x.key==='Escape')ferme()});
const depuis=()=>{const h=location.hash.match(/^#s=([\w-]{22})$/);if(h){if(A?.cle===h[1])return true;const x=mem();entre(h[1],x?.cle===h[1]?x.sk:null);return true}if(location.hash.startsWith('#s=')){A={faux:true};dessine();return true}return false};
addEventListener('hashchange',depuis);
return{get ouverte(){return !!A},depuis,dessine:()=>dessine(),dehors,mem,etat:()=>({R,A})}})();
