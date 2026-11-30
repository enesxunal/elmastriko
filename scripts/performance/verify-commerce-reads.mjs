import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';
const exports={};vm.runInThisContext('(function(exports){'+ts.transpileModule(fs.readFileSync('src/lib/commerce-settings-request.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText+'\n})')(exports);
let calls=0,fail=false;const read=exports.createInFlightReader(async()=>{calls++;if(fail)throw Error('offline');return {revision:calls}});
const a=read(),b=read(),c=read();assert.equal(a,b);assert.equal(b,c);assert.deepEqual(await Promise.all([a,b,c]),[{revision:1},{revision:1},{revision:1}]);assert.equal(calls,1);console.log('PASS three concurrent consumers use one request');
assert.deepEqual(await read(),{revision:2});console.log('PASS subsequent request fetches fresh settings');
fail=true;const x=read(),y=read();assert.equal(x,y);await assert.rejects(x,/offline/);await assert.rejects(y,/offline/);assert.equal(calls,3);console.log('PASS shared rejection');
fail=false;assert.deepEqual(await read(),{revision:4});console.log('PASS recovery after failed read');
