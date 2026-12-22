import {test,expect} from '@playwright/test'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'

test('a new worker waits for consent, saves, updates once and restarts offline',async({page:p,context})=>{
 test.setTimeout(70000)
 p.setDefaultTimeout(25000)
 p.on("pageerror",err=>console.error(err.message))
 p.on("response",r=>{if(!r.ok())console.log(r.status(),r.url())})
 // Serve two revisions of the real worker from an isolated Pages-style path.
 const root='/offline-games/bantay-and-me-scent/'
 let next=false
 const server=createServer((req,res)=>{
   const url=new URL(req.url!,'http://localhost')
   const name=url.pathname.slice(root.length)||'index.html'
   if(!url.pathname.startsWith(root)||! /^(assets\/)?[\w-]+\.[\w]+$/.test(name)){
     res.writeHead(404);res.end();return
   }
   const kinds:Record<string,string>={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',png:'image/png',webmanifest:'application/manifest+json'}
   try{
     const file=readFileSync('../bantay-and-me-scent/'+name)
     res.writeHead(200,{'Content-Type':kinds[name.split('.').pop()!]||'application/octet-stream','Cache-Control':'no-store'})
     res.end(name==='sw.js'&&next?file.toString().replace('-input2','-update-test'):file)
   }catch{res.writeHead(404);res.end()}
 })
 await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{
   const address=server.address()
   if(!address||typeof address==='string')throw Error('no port')
   const url='http://127.0.0.1:'+address.port+root+'?inspect'
   await p.goto(url)
   await p.waitForSelector('[data-step=meet]')
   await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
   await p.locator('#task').click()
   await p.locator('#talk').click()
   await p.getByText('Where did you last see it?').click()
   await p.getByText('Let Bantay smell it').click()
   await p.waitForSelector('[data-step=choose]')
   await p.locator('#pause').click()
   await p.getByLabel('Larger text').check()
   await p.locator('#resume').click()
   const pos=await p.locator('#game').getAttribute('data-x')
   await p.evaluate(()=>caches.open('ronin-bantay-release-test').then(()=>true))
   next=true
   await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update()})
   await expect(p.locator('#update')).toBeVisible({timeout:10000})
   let reloads=0
   p.on('framenavigated',()=>reloads++)
   await Promise.all([p.waitForEvent('load'),p.locator('#update').click()])
   await p.waitForSelector('[data-step=choose]')
   expect(await p.locator('#game').getAttribute('data-x')).toBe(pos)
   expect(await p.evaluate(()=>caches.has('ronin-bantay-release-test'))).toBe(true)
   await expect(p.locator('#big')).toBeChecked()
   expect(reloads).toBe(1)
   await context.setOffline(true)
   await p.reload()
   await p.waitForSelector('[data-step=choose]')
   await expect(p.locator('#sniff')).toBeVisible()
   await p.keyboard.down('ArrowLeft')
   await p.waitForSelector('[data-trend=stronger]')
   await p.keyboard.up('ArrowLeft')
   await expect(p.locator('#cue')).toContainText('Getting stronger')
   expect(await p.evaluate(()=>localStorage.getItem('ronin.bantay.adventure'))).toBeNull()
   expect(await p.evaluate(()=>localStorage.getItem('ronin.bantay.settings'))).toBeNull()
   await p.screenshot({path:'evidence/offline.png'})
 }finally{server.closeAllConnections();server.close()}
})
test('touch guard in a portrait iframe and rapid taps',async({page:p})=>{
 await p.goto('/?inspect')
 await p.setContent('<iframe width="390" height="780" src="/?inspect"></iframe>')
 const frame=p.frameLocator('iframe')
 await frame.locator('#game[data-step]').waitFor()
 await expect(frame.locator('canvas')).toHaveCSS('touch-action','none')
 await frame.locator('[data-action=pet]').dblclick()
 await expect(frame.locator('#game')).toHaveAttribute('data-pose','pet')
 await frame.locator('#pause').click()
 await expect(frame.locator('dialog')).toHaveCSS('touch-action','auto')
})
