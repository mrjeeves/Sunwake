// Start the actual generated documents with no injected code or network.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const file of process.argv.length>2?process.argv.slice(2):['Sunwake.html','sunwake/index.html']){
   const errors=[];
   const page=await browser.newPage({offline:true});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-500))});
   await page.goto(pathToFileURL(resolve(file)).href);
   await page.click('#go');
   if(await page.locator('#firstPost[open]').count())await page.click('#postSkip');
   await page.waitForSelector('body.bay[data-mode="fly"] #world');
   await page.click('#chart');
   await page.waitForSelector('#bayDialog[open]');
   await page.click('#closeChart');
   await page.waitForSelector('#bayDialog',{state:'hidden'});
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(file,'started offline and opened the bay map');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
