const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const sheets=['salon','harbor','clouds','neighbours','tailors','portraits','hillsides','harborcraft'].map(s=>fs.readFileSync(path.join(__dirname,s+'.webp')).toString('base64'));
const js = 'const pigmentData='+JSON.stringify(sheets)+';\n'+['brush','pigments','landscape','cast','books','route','currents','paths','storybook','tempest','sound','controls','wildlife','post','weather','story','letters','atlas','courier','soundings','country','districts','gazette','boroughs','lamplight','passages','joinery','wayside','tideglass','signals','backwaters','postroads','footpaths','lanes','streets','provinces','headwaters','roadside','terrain','lofts','interiors','guilds','towns','expeditions','squalls','finery','millwright','bayart','woodland','bellsong','frontier','oceanflight','flotilla','ledger','markers','nearby','quests','seachart','worldmap','relief','ocean','grove','village','rail','railway','wonders','ranges','cataracts','isles','airframe','sculpt','whales','pearl','storydye','plumage','companions','skyways','air','wisp','migration','handoff','channel','coast','navigation','explore','light','city','lotus','marvels','postcards','meadows','leafwork','sward','botany','errands','fitting','walks','residents','world','riverlights','gardens','voices','keepsakes','visits','flightdeck','airways','firefly','trailgames','trailart','ridebook','ridecraft','trailmagic','trailflight','dropin','wingmates','title','guardian','flight'].map(n=>read(n+'.js')).join('\n');
// This pinned Three build eagerly queries shader logs and uniform
// locations inside compile(), serialising all link jobs. Allow one
// opt-in submit pass. Keep normal error reporting on first use and fail
// the build if a vendor upgrade changes any of these internal hooks.
function parallelThree(){
 let code=read('vendor/three.min.js');
 function once(key,replacement){
  if(code.split(key).length!==2)throw Error('Review Three renderer hook: '+key);
  code=code.replace(key,()=>replacement);
 }
 once('i.uniforms=o.uniforms;const u=i.uniforms;', 'i.uniforms=o.uniforms;if(f.debug.prelinkOnly)return h;const u=i.uniforms;');
 once('a.linkProgram(x),t.debug.checkShaderErrors)', 'a.linkProgram(x),!t.debug.prelinkOnly&&t.debug.checkShaderErrors)');
 once('this.getUniforms=function(){return void 0===E&&', 'this.getUniforms=function(){if(void 0===E&&t.debug.checkShaderErrors&&!a.getProgramParameter(x,a.LINK_STATUS))console.error("Sunwake shader link failed",a.getProgramInfoLog(x),a.getShaderInfoLog(S),a.getShaderInfoLog(T));return void 0===E&&');
 // r128 normally builds mip levels before resolving multisample targets.
 // The light and focus passes need this frame's resolved colour at every LOD.
 once('J.updateRenderTargetMipmap(_),J.updateMultisampleRenderTarget(_)',
      'J.updateMultisampleRenderTarget(_),J.updateRenderTargetMipmap(_)');
 return code;
}
let page = read('page.html.in');
for (const [slot,content] of [
 ['DAWN',read('daybreak.css')],
 ['STYLE',read('game.css')+'\n'+read('flightdeck.css')+'\n'+read('ridebook.css')+'\n'+read('title.css')+'\n'+read('guardian.css')],
 ...['vellum','window','tansy'].map(name=>[name.toUpperCase(),fs.readFileSync(path.join(__dirname,name+'.webp')).toString('base64')]),
 ['SCRIPT',read('daybreak.js')+'\n'+js],
 ['THREE','/*'+read('vendor/THREE-LICENSE.txt')+'*/\n'+parallelThree()]
]) {
 const marker = '/*'+slot+'*/';
 if (!page.includes(marker) || !content.trim()) throw new Error('Missing Sunwake build input '+slot);
 page = page.replace(marker,()=>content);
}
new Function(read('daybreak.js')+'\n'+js);
// Render tests can consume the working source without changing either release.
module.exports=page;
if(require.main===module){
 for (const name of ['index.html','../Sunwake.html']) {
  fs.writeFileSync(path.join(__dirname,name),page);
 }
 console.log('Sunwake',Buffer.byteLength(page),'bytes,',require('node:zlib').gzipSync(page,{level:9}).length,'bytes gzipped');
}
