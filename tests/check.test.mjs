import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as cedar from '@cedar-policy/cedar-wasm/nodejs'
import {decision,clock} from '../src/engine.js'
import {readFileSync} from 'node:fs'
const plan=opts=>decision(cedar,{arrival:'07:10',departure:'08:05',transfer:20,delay:20,day:0,assist:false,confirmed:false,...opts})
test('ten minutes beyond boarding reserve allows recommendation',()=>assert.equal(plan().allowed,true))
test('nine extra minutes is tight',()=>assert.equal(plan({delay:21}).state,'tight'))
test('no extra time is tight',()=>assert.equal(plan({delay:30}).state,'tight'))
test('missed cutoff',()=>assert.equal(plan({delay:31}).slack,-1))
test('help confirmation can veto a permitted transfer',()=>{
 assert.equal(plan({assist:true}).decision,'deny')
 assert.equal(plan({assist:true,confirmed:true}).decision,'allow')
 assert.equal(plan({assist:true,confirmed:true,delay:45}).state,'miss')
})
test('overnight changes use IST day boundaries',()=>{
 const m=plan({arrival:'23:55',departure:'00:45',day:1})
 assert.equal(clock(m.eta),'00:15 (+1 day)')
 assert.equal(m.slack,5)
 assert.equal(clock(-1),'23:59 (previous day)')
})
test('reject ambiguous times, invalid input and backwards trips',()=>{
 for(const fields of [{arrival:''},{delay:-1},{transfer:0},{delay:0.5},{departure:'24:15'},{day:1},{departure:'07:09'}])assert.throws(()=>plan(fields))
})
test('historical observations have valid denominators',()=>{
 const cities=JSON.parse(readFileSync('public/winter.json'))
 assert.equal(Object.keys(cities).length,8)
 for(const c of Object.values(cities)){
  assert.equal(c.hours.length,24)
  assert.ok(c.hours.every(([a,b])=>a>=0&&a<=b&&b<=91))
 }
})
