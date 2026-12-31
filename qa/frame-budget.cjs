// Run after capture so logging or comparisons can't affect frame times.
// Feed the output of qa/canopy.cjs, one complete flight log per profile.
const fs=require('node:fs'),assert=require('node:assert/strict');
const logs=process.argv.slice(2);
assert(logs.length,'Supply one or more canopy logs');
for(const path of logs){
 const rows=fs.readFileSync(path,'utf8').split(/\r?\n/).filter(line=>line.startsWith('{"id":')).map(line=>JSON.parse(line));
 assert(rows.length,path+' has no frame samples');
 const passes=new Set();
 let worst=0,slowest=Infinity,late=0;
 for(const {id,high,interval,fps,worst:peak,late:misses,gl} of rows){
  const key=id+(high?' high':' low');
  assert(interval&&Number.isFinite(peak)&&Number.isFinite(fps)&&Number.isInteger(misses),'Need paced flights for '+key);
  assert.equal(gl,0,key+' WebGL error');
  assert(!passes.has(key),key+' duplicate');
  passes.add(key);
  worst=Math.max(worst,peak);
  slowest=Math.min(slowest,fps);
  late+=misses;
  if(fps<59.5||misses)console.warn(path,key,{fps,peak,misses});
 }
 for(let i=0;i<10;i++)for(const altitude of [' high',' low'])
  assert(passes.has(i+altitude),path+' missing zone '+i+altitude);
 console.log(path,{slowestFPS:slowest,worstMS:worst,late,target60:slowest>=59.5});
 if(late||slowest<30)process.exitCode=1;
}
