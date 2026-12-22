import { test,expect, type Page } from '@playwright/test'
async function start(p:Page,width=1366,height=768){
 await p.setViewportSize({width,height})
 await p.goto('/?inspect',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('#game[data-mood]')
 await p.evaluate(()=>document.fonts.ready)
}
const state=(p:Page)=>p.locator('#game').evaluate(e=>({...e.dataset}))
const snap=(p:Page,name:string)=>p.screenshot({path:'evidence/'+name+'.png'})
test('meeting, affection, play and memories',async({page:p})=>{
 await start(p)
 await snap(p,'home')
 await p.getByText('Pet',{exact:true}).click()
 await p.waitForSelector('[data-pose=pet]')
 await snap(p,'pet')
 await p.getByText('Play',{exact:true}).click()
 await p.waitForSelector('[data-mood=chase]')
 await snap(p,'fetch')
 await p.waitForSelector('[data-mood=celebrate]')
 await p.getByLabel('Journal').click()
 await expect(p.locator('#memories li')).toHaveCount(2)
})
test('take the long way around the bench, then recall',async({page:p})=>{
 await start(p)
 await p.keyboard.press('x')
 await p.mouse.click(200,492)
 await p.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#game')!.dataset.x)<135)
 await p.keyboard.press('c')
 await p.waitForFunction(()=>{
   const d=document.querySelector<HTMLElement>('#game')!.dataset
   return Math.hypot(Number(d.dogX)-Number(d.x),Number(d.dogY)-Number(d.y))<35
 })
 await snap(p,'west')
})
test('portrait simultaneous controls, interruption, text and rotation',async({browser})=>{
 const p=await browser.newPage({hasTouch:true,isMobile:true})
 await start(p,390,844)
 await snap(p,'portrait')
 const s=await p.context().newCDPSession(p)
 const touch=(type:'touchStart'|'touchEnd'|'touchMove',...touchPoints:{id:number,x:number,y:number}[])=>s.send('Input.dispatchTouchEvent',{type,touchPoints})
 const stick={id:1,x:106,y:765},play={id:2,x:345,y:782}
 await touch('touchStart',stick)
 await touch('touchStart',stick,play)
 await p.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#game')!.dataset.x)>328)
 await touch('touchEnd')
 await p.waitForTimeout(100)
 const a=await state(p)
 expect(+a.x!).toBeGreaterThan(321)
 expect(a.mood).toBe('bow')
 await touch('touchStart',stick)
 await p.waitForTimeout(120)
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await p.waitForTimeout(80)
 const x=(await state(p)).x
 await p.waitForTimeout(250)
 expect((await state(p)).x).toBe(x)
 await touch('touchEnd')
 await p.getByLabel('Pause').tap()
 await p.getByLabel('Larger text').check()
 await expect(p.locator('#stick')).toHaveCSS('touch-action','none')
 await expect(p.locator('dialog')).toHaveCSS('touch-action','auto')
 await p.setViewportSize({width:844,height:390})
 await p.getByText('Back to the lane').tap()
 await p.waitForFunction(()=>document.querySelector('canvas')!.width===704)
 expect(Math.abs(Number((await state(p)).camX))).toBeLessThan(40)
 await snap(p,'landscape')
 await p.close()
})
test('walk, occlusion, idle and frames',async({page:p})=>{
 await start(p,1024,768)
 await p.keyboard.down('ArrowUp');await p.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#game')!.dataset.y)<218);await p.keyboard.up('ArrowUp')
 await p.keyboard.down('ArrowLeft');await p.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#game')!.dataset.x)<215);await p.keyboard.up('ArrowLeft');await p.waitForSelector('[data-alpha^="0.3"]')
 console.log(await state(p))
 await snap(p,'bench')
 await p.waitForSelector('[data-pose=sleep]',{timeout:31000})
 await snap(p,'sleep')
 console.log('rAF fps',await p.evaluate(async()=>{
   const t=performance.now()
   for(let j=0;j<120;j++)await new Promise(requestAnimationFrame)
   return 120000/(performance.now()-t)
 }))
})
test('record actual running frames during fetch',async({page:p})=>{
 await start(p)
 await p.keyboard.press('f')
 await p.waitForSelector('[data-mood=chase]')
 const frames=await p.evaluate(async()=>{
   const data=document.querySelector<HTMLElement>('#game')!.dataset
   const game=document.querySelector('canvas')!
   const strip=document.createElement('canvas')
   strip.width=8*72;strip.height=64
   const c=strip.getContext('2d')!
   let i=0,last=''
   for(let j=0;j<60&&i<8;j++){
     await new Promise(requestAnimationFrame)
     if(data.mood==='chase'&&last!==data.frame){
       last=data.frame!
       c.drawImage(game,Math.round(Number(data.dogX))-Number(data.camX)-36,Math.round(Number(data.dogY))-Number(data.camY)-56,72,64,72*i++,0,72,64)
     }
   }
   return {url:strip.toDataURL(),i}
 })
 const fs=await import('node:fs')
 fs.writeFileSync('evidence/gait.png',Buffer.from(frames.url.split(',')[1],'base64'))
 expect(frames.i).toBe(8)
})
test('extended loop keeps the scene bounded and recovers a backup',async({page:p})=>{
 test.setTimeout(105000)
 await start(p,800,600)
 await p.keyboard.press('e')
 await p.waitForSelector('[data-pose=pet]')
 await p.waitForTimeout(3000)
 const nodes=await p.locator('*').count()
 for(let i=0;i<6;i++){
   await p.keyboard.press('f')
   await p.waitForSelector('[data-mood=chase]')
   await p.waitForSelector('[data-mood=celebrate]')
   const key=i%2?'ArrowRight':'ArrowLeft'
   await p.keyboard.down(key)
   await p.waitForTimeout(800)
   await p.keyboard.up(key)
   await p.keyboard.press('c')
   await p.waitForTimeout(1200)
 }
 expect(await p.locator('*').count()).toBe(nodes)
 await p.waitForTimeout(3000)
 const backup=await p.evaluate(()=>localStorage.getItem('ronin.scent-preview.adventure.backup'))
 expect(backup).toContain('scratch')
 // Stop this page before deliberately corrupting only the isolated test save.
 await p.goto('/FONT-LICENSE.txt')
 await p.evaluate(()=>localStorage.setItem('ronin.scent-preview.adventure','{'))
 await p.goto('/?inspect')
 await p.waitForSelector('[data-step=meet]')
 await p.locator('#book').click()
 await expect(p.locator('#memories')).toContainText('scratch')
})
