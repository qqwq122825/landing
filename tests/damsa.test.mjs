import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('resources/pages/damsa.html'),script=read('public/themes/damsa/damsa.js');
const box={window:{}};vm.runInNewContext(read('public/themes/damsa/i18n.js'),box);const dictionary=box.window.DAMSA_I18N;
const languages=['id','en','de','fr','ja','hi','es','zh-TW'];

test('Damsa keeps the verified hotlink set and platform-only download wiring',()=>{
 assert.equal((html.match(/class="[^"]*download-link/g)||[]).length,30);
 assert.equal((html.match(/https:\/\/sum812m\.site\/damsa\/images\//g)||[]).length,20);
 assert.equal((html.match(/\.gif"/g)||[]).length,3);assert.equal((html.match(/\.jpg"/g)||[]).length,17);
 assert.doesNotMatch(html+script,/adm\/api|qq\.com|MeetU|trackingUuid|fbq\(|ttq|gtag|sendBeacon|fetch\(|location\.(?:href\s*=|assign\(|replace\()/);
 assert.equal((html.match(/data-hub-logo/g)||[]).length,2);assert.match(html,/data-hub-name>meet Live/);
 for(const anchor of html.matchAll(/<a\b[^>]*class="[^"]*download-link[^>]*>/g))assert.match(anchor[0],/href="#download"/);
});

test('Damsa exposes eight complete source-language dictionaries',()=>{
 assert.deepEqual(Object.keys(dictionary),languages);const keys=Object.keys(dictionary.id).sort();assert.equal(keys.length,16);
 for(const lang of languages){assert.deepEqual(Object.keys(dictionary[lang]).sort(),keys,lang);for(const key of keys)assert.ok(dictionary[lang][key].trim(),`${lang}.${key}`);}
 const used=[...html.matchAll(/data-i18n(?:-aria-label)?="([^"]+)"/g)].map(m=>m[1]);for(const key of used)assert.ok(key in dictionary.id,key);
 assert.deepEqual([...html.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),languages);
	 assert.match(html,/<html lang="es" dir="ltr">/);assert.match(html,/<option value="es" selected>Español<\/option>/);
	 assert.match(html,/<span data-i18n="download">Descargar e instalar<\/span>/);assert.match(html,/damsa\.js\?v=20261204-3/);
});

function run({query='',languages:preferred=['en-US'],saved,blocked=false,slug='fixture'}={}){
 const events={};let storedKey;const textNode={dataset:{i18n:'download'},textContent:''},ariaNode={dataset:{i18nAriaLabel:'comment'},setAttribute(k,v){this[k]=v;}},meta={setAttribute(){}};
 const selector={value:'',setAttribute(k,v){this[k]=v;},addEventListener(type,fn){(events[type]??=[]).push(fn);}};
 const root={lang:'id',dir:'ltr'};
 const document={documentElement:root,title:'',querySelectorAll(sel){return sel==='[data-i18n]'?[textNode]:sel==='[data-i18n-aria-label]'?[ariaNode]:[];},querySelector(){return meta;},getElementById(){return selector;}};
	 const href='https://fixture.invalid/p/'+slug+query;
	 const location={href,pathname:'/p/'+slug,search:new URL(href).search};
 const localStorage={getItem(key){storedKey=key;if(blocked)throw Error('blocked');return saved;},setItem(key,value){if(blocked)throw Error('blocked');storedKey=key;saved=value;}};
 const history={replaceState(a,b,value){location.href=String(value);}};
 const window={DAMSA_I18N:dictionary,HUB_PAGE:{slug,appName:'meet Live'},dispatchEvent(){}};
 vm.runInNewContext(script,{window,document,location,localStorage,history,navigator:{languages:preferred,language:preferred[0]},URL,URLSearchParams,CustomEvent:class{constructor(name,options){this.name=name;this.detail=options.detail;}}});
 return {root,textNode,ariaNode,selector,change(value){selector.value=value;events.change.forEach(fn=>fn());},location,key:()=>storedKey,saved:()=>saved};
}

test('Damsa language resolution uses URL, project storage, browser preference, then Spanish',()=>{
 for(const lang of languages){const f=run({query:'?lang='+lang});assert.equal(f.root.lang,lang);assert.equal(f.textNode.textContent,dictionary[lang].download);}
 assert.equal(run({query:'?lang=de-DE',saved:'es',languages:['fr']}).root.lang,'de');
 assert.equal(run({saved:'hi-IN',languages:['ja']}).root.lang,'hi');
	 assert.equal(run({languages:['xx','fr-FR']}).root.lang,'fr');assert.equal(run({languages:['xx']}).root.lang,'es');
	 for(const tag of ['zh','zh-TW','zh-HK','zh-Hant'])assert.equal(run({languages:[tag]}).root.lang,'zh-TW',tag);
	 assert.equal(run({saved:'zh-HK',languages:['en-US']}).root.lang,'zh-TW');assert.match(run().key(),/^hub:damsa:language:v2:/);
 assert.equal(run({blocked:true,languages:['es-MX']}).root.lang,'es');assert.notEqual(run({slug:'one'}).key(),run({slug:'two'}).key());
});

test('Damsa manual switching preserves URL parameters and keeps the shared platform defaults',()=>{
 const f=run({query:'?fbclid=keep&lang=id#live'});f.change('es');const url=new URL(f.location.href);
 assert.equal(url.pathname,'/p/fixture');assert.equal(url.searchParams.get('fbclid'),'keep');assert.equal(url.searchParams.get('lang'),'es');assert.equal(url.hash,'#live');assert.equal(f.saved(),'es');assert.equal(f.root.dir,'ltr');
 assert.match(read('app/bootstrap.php'),/const HUB_TEMPLATES=\['damsa','ensa'/);assert.match(read('app/bootstrap.php'),/const HUB_DEFAULT_TEMPLATES=\['feiyue','dptv'\]/);assert.match(read('app/routes.php'),/\['id'=>'damsa','name'=>'meet Live \/ Damsa'/);
 assert.match(read('app/console.html'),/name="allowedTemplates" value="damsa"/);assert.match(read('app/tenant.html'),/data-template="damsa" hidden/);
});
