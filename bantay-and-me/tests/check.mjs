import { chromium } from '@playwright/test'
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
for(const [width,height] of [[1366,768],[390,844]]){
 const p=await browser.newPage({viewport:{width,height}})
 p.on('pageerror',console.error)
 p.on('console',m=>console.log(m.text().slice(0,120)))
 await p.goto('http://localhost:4173/?inspect')
 await p.waitForTimeout(1350)
 await p.screenshot({path:'evidence/review-'+width+'.png'})
 console.log(await p.locator('#game').evaluate(e=>[e.dataset,e.innerHTML.slice(0,200)]))
 await p.close()
}
await browser.close()
