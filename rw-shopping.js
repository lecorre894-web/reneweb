/* René Web Shopping: direct merchant searches, no scraping, no affiliate IDs or purchase automation. */
(function(root){
'use strict';
const provider=(id,name,kind,host,path,param)=>({id,name,kind,host,path,param});
const markets={
 FR:[provider('idealo','idealo','compare','www.idealo.fr','/preisvergleich/MainSearchProductCategory.html','q'),provider('amazon','Amazon','store','www.amazon.fr','/s','k'),provider('ebay','eBay','market','www.ebay.fr','/sch/i.html','_nkw'),provider('fnac','Fnac','store','www.fnac.com','/SearchResult/ResultList.aspx','Search'),provider('cdiscount','Cdiscount','store','www.cdiscount.com','/search/10/','search')],
 DE:[provider('idealo','idealo','compare','www.idealo.de','/preisvergleich/MainSearchProductCategory.html','q'),provider('amazon','Amazon','store','www.amazon.de','/s','k'),provider('ebay','eBay','market','www.ebay.de','/sch/i.html','_nkw')],
 GB:[provider('idealo','idealo','compare','www.idealo.co.uk','/preisvergleich/MainSearchProductCategory.html','q'),provider('amazon','Amazon','store','www.amazon.co.uk','/s','k'),provider('ebay','eBay','market','www.ebay.co.uk','/sch/i.html','_nkw')],
 US:[provider('amazon','Amazon','store','www.amazon.com','/s','k'),provider('ebay','eBay','market','www.ebay.com','/sch/i.html','_nkw'),provider('walmart','Walmart','store','www.walmart.com','/search','q'),provider('bestbuy','Best Buy','store','www.bestbuy.com','/site/searchpage.jsp','st')],
 CA:[provider('amazon','Amazon','store','www.amazon.ca','/s','k'),provider('ebay','eBay','market','www.ebay.ca','/sch/i.html','_nkw'),provider('walmart','Walmart','store','www.walmart.ca','/search','q')],
 ES:[provider('idealo','idealo','compare','www.idealo.es','/preisvergleich/MainSearchProductCategory.html','q'),provider('amazon','Amazon','store','www.amazon.es','/s','k'),provider('ebay','eBay','market','www.ebay.es','/sch/i.html','_nkw')],
 IT:[provider('idealo','idealo','compare','www.idealo.it','/preisvergleich/MainSearchProductCategory.html','q'),provider('amazon','Amazon','store','www.amazon.it','/s','k'),provider('ebay','eBay','market','www.ebay.it','/sch/i.html','_nkw')],
 JP:[provider('amazon','Amazon','store','www.amazon.co.jp','/s','k'),provider('yahoo','Yahoo! Shopping','market','shopping.yahoo.co.jp','/search','p')],
 PT:[provider('kuantokusta','KuantoKusta','compare','www.kuantokusta.pt','/search','q'),provider('ebay','eBay international','market','www.ebay.com','/sch/i.html','_nkw')],
 WORLD:[provider('ebay','eBay international','market','www.ebay.com','/sch/i.html','_nkw'),provider('etsy','Etsy','market','www.etsy.com','/search','q'),provider('amazon','Amazon US','store','www.amazon.com','/s','k')]
};
// Cdiscount uses a path-based search; no extra parameters.
function links(query,country='FR',kind='all'){
 if(typeof query!=='string'||query.trim().length<1||query.trim().length>150||/[\u0000-\u001f\u007f]/.test(query))return [];
 if(!['all','compare','store','market'].includes(kind))return [];
 const q=query.trim(),list=markets[country]||markets.WORLD;
 return list.filter(p=>kind==='all'||p.kind===kind).map(p=>{
 const u=new URL('https://'+p.host+p.path);
 if(p.id==='cdiscount')u.pathname+=encodeURIComponent(q)+'.html';else u.searchParams.set(p.param,q);
 return {id:p.id,name:p.name,kind:p.kind,url:u.href,country:Object.hasOwn(markets,country)?country:'WORLD'};
 });
}
const api={links,markets};if(typeof module==='object'&&module.exports){module.exports=api;return}
const translations={
 fr:['Shopping','Rechercher un produit…','Rechercher','Pays / marché','Toutes les sources','Comparateurs','Boutiques','Places de marché','Ouvrir les offres','Saisis un produit pour rechercher les offres.','sources de recherche','Aucune source pour ce filtre.','Les prix et disponibilités sont consultés sur les sites d’origine. Aucun prix inventé, aucun achat automatique, aucun lien affilié ajouté.','International'],
 en:['Shopping','Search for a product…','Search','Country / market','All sources','Price comparison','Stores','Marketplaces','Open offers','Enter a product to search offers.','search sources','No sources for this filter.','Prices and availability are shown by the original sites. No invented prices, automated purchases or added affiliate links.','International'],
 de:['Shopping','Produkt suchen…','Suchen','Land / Markt','Alle Quellen','Preisvergleich','Shops','Marktplätze','Angebote öffnen','Produkt eingeben.','Suchquellen','Keine Quellen für diesen Filter.','Preise und Verfügbarkeit auf den Originalseiten. Keine erfundenen Preise, automatischen Käufe oder Affiliate-Links.','International'],
 es:['Compras','Buscar un producto…','Buscar','País / mercado','Todas las fuentes','Comparadores','Tiendas','Mercados','Abrir ofertas','Introduce un producto.','fuentes de búsqueda','Sin fuentes para este filtro.','Precios y disponibilidad en los sitios originales. Sin precios inventados, compras automáticas ni afiliación añadida.','Internacional'],
 it:['Shopping','Cerca un prodotto…','Cerca','Paese / mercato','Tutte le fonti','Comparatori','Negozi','Marketplace','Apri offerte','Inserisci un prodotto.','fonti di ricerca','Nessuna fonte per questo filtro.','Prezzi e disponibilità sui siti originali. Nessun prezzo inventato, acquisto automatico o link affiliato aggiunto.','Internazionale'],
 pt:['Compras','Pesquisar um produto…','Pesquisar','País / mercado','Todas as fontes','Comparadores','Lojas','Marketplaces','Abrir ofertas','Introduza um produto.','fontes de pesquisa','Sem fontes para este filtro.','Preços e disponibilidade nos sites originais. Sem preços inventados, compras automáticas ou links afiliados adicionados.','Internacional'],
 ja:['ショッピング','商品を検索…','検索','国・市場','すべての検索先','価格比較','ショップ','マーケットプレイス','商品一覧を開く','商品名を入力してください。','検索先','該当する検索先がありません。','価格と在庫は元のサイトで確認してください。架空の価格、自動購入、追加のアフィリエイトリンクはありません。','海外']
};
const $=s=>document.querySelector(s),params=new URLSearchParams(location.search),lang=params.get('rwlang')||'fr',t=translations[lang]||translations.fr;
document.documentElement.lang=lang;document.title=t[0];$('#heading').textContent=t[0];$('#q').placeholder=t[1];$('#q').setAttribute('aria-label',t[1]);$('#submit').textContent=t[2];$('#market').setAttribute('aria-label',t[3]);$('#kind').setAttribute('aria-label',t[4]);$('#note').textContent=t[12];$('#status').textContent=t[9];
const market=$('#market'),kind=$('#kind');let dn;try{dn=new Intl.DisplayNames([lang],{type:'region'})}catch{}
for(const c of Object.keys(markets)){const o=document.createElement('option');o.value=c;o.textContent=c==='WORLD'?t[13]:(dn?.of(c)||c);market.append(o)}
market.value=Object.hasOwn(markets,params.get('rwcountry'))?params.get('rwcountry'):'WORLD';
for(const [i,k] of ['all','compare','store','market'].entries()){const o=document.createElement('option');o.value=k;o.textContent=t[4+i];kind.append(o)}
function show(){const q=$('#q').value.trim(),out=$('#results');out.replaceChildren();if(!q){$('#status').textContent=t[9];return}const result=links(q,market.value,kind.value);$('#status').textContent=result.length?result.length+' '+t[10]:t[11];for(const p of result){const a=document.createElement('article'),h=document.createElement('h2'),tag=document.createElement('p'),link=document.createElement('a');h.textContent=p.name;tag.textContent=t[{compare:5,store:6,market:7}[p.kind]];link.textContent=t[8];link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';a.append(h,tag,link);out.append(a)}}
$('#search').addEventListener('submit',e=>{e.preventDefault();show()});market.addEventListener('change',show);kind.addEventListener('change',show);$('#q').focus();
})(typeof globalThis==='object'?globalThis:this);
