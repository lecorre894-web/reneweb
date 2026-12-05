/* René Web 8.6: local UI dictionaries; no network translation. */
(function(root){
'use strict';
const keys=["Accueil","Nouvel onglet","Privé","TV","Radio","Monde","Télécommande","Lecteur","Zone sensible","Rechercher","Favoris","Historique","Téléchargements","Paramètres","Langue","Pays","Automatique","Appliquer","adresse ou recherche (sans Google)…","Rechercher une chaîne ou une radio","Tout","Reprendre","★ Favoris","🌍 Monde","Toutes les chaînes","Chaînes du pays","EN DIRECT","Chargement des chaînes…","rien ici pour l’instant","Précédent","Suivant","Recharger","Fermer","Plein écran","À suivre","Précédente","Suivante","Favori","RENÉ WEB · SANS GOOGLE"];
const dict={"en":["Home","New tab","Private","TV","Radio","World","Remote control","Player","Sensitive mode","Search","Bookmarks","History","Downloads","Settings","Language","Country","Automatic","Apply","Address or search (without Google)…","Search for a TV or radio station","All","Resume","★ Favorites","🌍 World","All channels","Local channels","LIVE","Loading channels…","Nothing here yet","Back","Forward","Reload","Close","Full screen","Up next","Previous","Next","Favorite","RENÉ WEB · WITHOUT GOOGLE"],"de":["Startseite","Neuer Tab","Privat","TV","Radio","Welt","Fernbedienung","Player","Sensibler Modus","Suchen","Lesezeichen","Verlauf","Downloads","Einstellungen","Sprache","Land","Automatisch","Anwenden","Adresse oder Suche (ohne Google)…","TV- oder Radiosender suchen","Alle","Fortsetzen","★ Favoriten","🌍 Welt","Alle Sender","Lokale Sender","LIVE","Sender werden geladen…","Noch keine Inhalte","Zurück","Weiter","Neu laden","Schließen","Vollbild","Als Nächstes","Zurück","Weiter","Favorit","RENÉ WEB · OHNE GOOGLE"],"es":["Inicio","Nueva pestaña","Privado","TV","Radio","Mundo","Control remoto","Reproductor","Modo sensible","Buscar","Marcadores","Historial","Descargas","Configuración","Idioma","País","Automático","Aplicar","Dirección o búsqueda (sin Google)…","Buscar un canal de TV o radio","Todo","Continuar","★ Favoritos","🌍 Mundo","Todos los canales","Canales locales","EN DIRECTO","Cargando canales…","Todavía no hay contenido","Atrás","Adelante","Recargar","Cerrar","Pantalla completa","A continuación","Anterior","Siguiente","Favorito","RENÉ WEB · SIN GOOGLE"],"it":["Home","Nuova scheda","Privato","TV","Radio","Mondo","Telecomando","Lettore","Modalità sensibile","Cerca","Preferiti","Cronologia","Download","Impostazioni","Lingua","Paese","Automatico","Applica","Indirizzo o ricerca (senza Google)…","Cerca un canale TV o radio","Tutti","Riprendi","★ Preferiti","🌍 Mondo","Tutti i canali","Canali locali","IN DIRETTA","Caricamento canali…","Nessun contenuto per ora","Indietro","Avanti","Ricarica","Chiudi","Schermo intero","A seguire","Precedente","Successivo","Preferito","RENÉ WEB · SENZA GOOGLE"],"pt":["Início","Novo separador","Privado","TV","Rádio","Mundo","Controlo remoto","Leitor","Modo sensível","Pesquisar","Favoritos","Histórico","Transferências","Definições","Idioma","País","Automático","Aplicar","Endereço ou pesquisa (sem Google)…","Pesquisar um canal de TV ou rádio","Todos","Retomar","★ Favoritos","🌍 Mundo","Todos os canais","Canais locais","EM DIRETO","A carregar canais…","Ainda sem conteúdo","Voltar","Avançar","Recarregar","Fechar","Ecrã inteiro","A seguir","Anterior","Seguinte","Favorito","RENÉ WEB · SEM GOOGLE"],"ja":["ホーム","新しいタブ","プライベート","テレビ","ラジオ","世界","リモコン","プレーヤー","機密モード","検索","ブックマーク","履歴","ダウンロード","設定","言語","国","自動","適用","アドレスまたは検索（Google なし）…","テレビ・ラジオ局を検索","すべて","再開","★ お気に入り","🌍 世界","すべてのチャンネル","国内チャンネル","ライブ","チャンネルを読み込み中…","コンテンツはまだありません","戻る","進む","再読み込み","閉じる","全画面","次の番組","前へ","次へ","お気に入り","RENÉ WEB · GOOGLE なし"]};
const languages={fr:'Français',en:'English',de:'Deutsch',es:'Español',it:'Italiano',pt:'Português',ja:'日本語'};
const defaultCountries={fr:'FR',en:'US',de:'DE',es:'ES',it:'IT',pt:'PT',ja:'JP'};
function resolve(locale,language,country,systemCountry){
 let parsed;try{parsed=new Intl.Locale(locale||'fr-FR')}catch(e){parsed=new Intl.Locale('fr-FR')}
 const lang=Object.hasOwn(languages,language)?language:Object.hasOwn(languages,parsed.language)?parsed.language:'en';
 const region=/^[A-Z]{2}$/.test(country||'')?country:/^[A-Z]{2}$/.test(systemCountry||'')?systemCountry:/^[A-Z]{2}$/.test(parsed.region||'')?parsed.region:(defaultCountries[parsed.language]||'US');
 return {lang,country:region};
}
function prioritize(list,country){return list.slice().sort((a,b)=>Number(b.cc===country)-Number(a.cc===country))}
function translator(lang){return s=>{const i=keys.indexOf(s);return i>=0&&dict[lang]?dict[lang][i]:s}}
const api={resolve,prioritize,translator,keys,languages};
if(typeof module==='object'&&module.exports){module.exports=api;return}
const query=new URLSearchParams(location.search);
const read=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
let selection={language:query.get('rwlang')||read('rw86language'),country:query.get('rwcountry')||read('rw86country')};
const os=root.RWSystemLocale||{};const locale=os.language||navigator.language;
let state=resolve(locale,selection.language,selection.country,os.country);
function t(s){return translator(state.lang)(s)}
function url(value){try{const u=new URL(value,location.href);if(u.protocol==='file:'&&/\/webtv\.html$/i.test(u.pathname)){u.searchParams.set('rwlang',state.lang);u.searchParams.set('rwcountry',state.country);return u.href}}catch(e){}return value}
function set(language,country){selection={language,country};state=resolve(locale,language,country,os.country);try{localStorage.setItem('rw86language',language);localStorage.setItem('rw86country',country)}catch(e){}document.documentElement.lang=state.lang}
function mount(parent,onApply){
 const wrap=document.createElement('span');wrap.style.cssText='display:inline-flex;align-items:center;gap:4px;flex-shrink:0';
 const l=document.createElement('select'),c=document.createElement('select'),b=document.createElement('button');
 for(const el of [l,c])el.style.cssText='max-width:122px;background:#111821;color:#d7e3ee;border:1px solid #2a3a4c;padding:5px;border-radius:6px';
 function option(el,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;el.append(o)}
 option(l,'',t('Automatique'));for(const [k,v] of Object.entries(languages))option(l,k,v);
 option(c,'',t('Automatique'));let dn;try{dn=new Intl.DisplayNames([state.lang],{type:'region',fallback:'none'})}catch(e){}
 const regions=[];for(let i=65;i<=90;i++)for(let j=65;j<=90;j++){const k=String.fromCharCode(i,j);let n;try{n=dn?.of(k)}catch(e){}if(n&&n!==k&&!['ZZ','XA','XB','EU','UN','QO'].includes(k))regions.push([k,n])}
 if(!regions.some(x=>x[0]===state.country))regions.push([state.country,state.country]);regions.sort((a,b)=>a[1].localeCompare(b[1],state.lang));for(const [k,n] of regions)option(c,k,n);
 l.value=selection.language||'';c.value=selection.country||'';l.title=l.ariaLabel=t('Langue');c.title=c.ariaLabel=t('Pays');b.textContent=t('Appliquer');b.onclick=()=>{set(l.value,c.value);onApply();wrap.remove();mount(parent,onApply)};
 wrap.append(l,c,b);parent.append(wrap);
}
document.documentElement.lang=state.lang;
root.RWIntl={t,url,set,mount,prioritize,get lang(){return state.lang},get country(){return state.country}};
})(typeof globalThis==='object'?globalThis:this);
