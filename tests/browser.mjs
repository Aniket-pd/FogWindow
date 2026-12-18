import {chromium} from 'playwright-core'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const ctx=await b.newContext({viewport:{width:1360,height:980}})
 const p=await ctx.newPage()
 const errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 const url=process.env.URL||'http://127.0.0.1:4289/'
 await p.goto(url,{waitUntil:'domcontentloaded'})
 p.setDefaultTimeout(15000)
 const see=async(id,s)=>{await p.locator(id).filter({hasText:s}).waitFor()}
 await see('#status','Tight')
 await see('#offline','Ready offline')
 async function audit(){
 const {violations}=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
 for(const v of violations)errs.push([v.id,v.nodes.map(n=>n.target).slice(0,4)])
 }
 await audit()
 await p.click('#forecast')
 await p.waitForFunction(()=>!document.querySelector('#forecast').disabled)
 console.log('Open-Meteo',await p.textContent('#outlook'))
 await p.selectOption('#city','Other station in India')
 await see('#noWeather','Planning without weather')
 assert.equal(await p.isVisible('#forecast'),false)
 await p.selectOption('#city','Delhi')
 await p.click('#stress summary');await p.click('#apply')
 await see('#status','15 min short')
 await p.fill('#late','10')
 await see('#status','20 min to spare')
 await p.check('#assist');await see('#status','Confirm assistance')
 await p.click('#staff');await see('#hiRequest','08:05');await p.keyboard.press('Escape')
 await p.check('#confirmed');await see('#status','20 min to spare')
 await p.click('#compare');await p.fill('#later','09:00');await see('#other','Confirm assistance')
 await p.click('#use');assert.equal(await p.isChecked('#confirmed'),false)
 await p.click('#reset');await p.fill('#arr','23:45');await p.fill('#dep','00:40')
 await see('#status','within 24 hours')
 await p.check('#day');await see('#leave','+1 day')
 await p.click('#lang')
 await see('#status','अतिरिक्त')
 await p.click('#why summary')
 await audit()
 for(const language of [0,1]){
 for(const width of [320,375,412,768,960,1440]){
 await p.setViewportSize({width,height:800})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width+' '+language)
 }
 await p.click('#lang')
 }
 await p.evaluate(()=>navigator.serviceWorker.ready)
 await ctx.setOffline(true)
 await p.reload({waitUntil:'domcontentloaded'})
 await see('#status','Tight')
 await p.fill('#late','65');await see('#status','35 min short')
 await p.click('#forecast');await see('#outlook','unavailable')
 assert.deepEqual(errs,[])
 console.log('Passed Cedar, assistance, fog, alternatives, overnight, axe, Hindi, responsive and offline checks')
}finally{await b.close()}
