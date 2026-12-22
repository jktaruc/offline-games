import {test,expect,type Page} from '@playwright/test'
async function headTo(p:Page,x:number){
  const dir=Number(await p.locator('#game').getAttribute('data-x'))<x
  const key=dir?'ArrowRight':'ArrowLeft'
  await p.keyboard.down(key)
  await p.waitForFunction(({x,dir})=>{
    const dx=Number(document.querySelector<HTMLElement>('#game')!.dataset.x)-x
    return dir?dx>=0:dx<=0
  },{x,dir},{timeout:24000})
  await p.keyboard.up(key)
  await p.waitForTimeout(250)
}
async function lane(p:Page){
  p.on("pageerror",e=>console.error(e.message))
  await p.goto('/?inspect')
  await p.waitForSelector('[data-mood]')
  await p.keyboard.down('ArrowDown')
  await p.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#game')!.dataset.y)>265)
  await p.keyboard.up('ArrowDown')
}
test('walk to the store, meet neighbours, then visit the court',async({page:p})=>{
  test.setTimeout(95000)
  await lane(p)
  await headTo(p,133)
  await p.locator('#talk').click()
  await expect(p.locator('#speaker')).toHaveText('Ate Mila')
  await p.locator('#resume').click()
  await headTo(p,-314)
  await p.screenshot({path:'evidence/shop.png'})
  await headTo(p,921)
  await p.screenshot({path:'evidence/court.png'})
})
const choose=(p:Page,name:string)=>p.getByRole('button',{name,exact:true}).click()
async function talk(p:Page,name:string){
  await p.locator('#talk').filter({hasText:name}).click()
}
async function fork(p:Page){
  await lane(p)
  await headTo(p,155)
  await talk(p,'Mila')
  await choose(p,'Where did you last see it?')
  await choose(p,'Let Bantay smell it')
  await p.waitForSelector('[data-pose=sniff]')
  await p.waitForSelector('[data-step=choose]')
  await expect(p.locator('dialog')).not.toBeVisible()
  await expect(p.locator('#task')).toHaveText('Guide me')
  await expect(p.locator('#sniff')).toBeVisible()
}
for(const foodFirst of [true,false])test('unguided case, wrong guess, recovery and free roam · '+(foodFirst?'food':'porch'),async({page:p})=>{
  test.setTimeout(150000)
  await p.setViewportSize(foodFirst?{width:390,height:844}:{width:844,height:390})
  await fork(p)
  const bbq=async()=>{
    await headTo(p,-219)
    await talk(p,'Jun')
    await choose(p,'Check the blue strip')
    await choose(p,'Record the paw prints')
  }
  const porch=async()=>{
    await headTo(p,906)
    await talk(p,'Lola')
    await choose(p,'Look beside the pots')
    await choose(p,'Sketch the tracks')
  }
  if(foodFirst){await bbq();await porch()}
  else {await porch();await bbq();await headTo(p,906)}
  await talk(p,'Lola')
  await choose(p,'A bird flew off with it')
  await choose(p,'Look again')
  await choose(p,'A kitten dragged it here')
  await p.waitForSelector('[data-pose=dig]')
  await talk(p,'Lola')
  await choose(p,'Lift the lid together')
  await choose(p,'Back to the lane')
  await p.waitForSelector('[data-step=return]')
  await headTo(p,143)
  await talk(p,'Mila')
  await choose(p,'Offer a high five')
  await p.waitForSelector('[data-step=free]')
  await expect(p.locator('#task')).toBeHidden()
  await p.locator('#pause').click()
  await choose(p,'High five')
  await p.waitForSelector('[data-pose=paw]')
  await p.reload()
  await p.waitForSelector('[data-step=free]')
  await p.locator('#book').click()
  await expect(p.locator('#memories')).toContainText('The Missing Slipper')
})

test('pause, sniff, fading, turn back, pet controls and optional guide',async({browser})=>{
  test.setTimeout(80000)
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  await fork(p)
  const game=p.locator('#game')
  const start=await game.getAttribute('data-x')
  await expect(game).toHaveAttribute('data-facing','1')
  await p.locator('#sniff').tap()
  await expect(game).toHaveAttribute('data-facing','3')
  await expect(p.locator('#cue')).toContainText('Flowers')
  await p.locator('#pause').tap()
  await p.getByLabel('Larger text').check()
  await p.getByLabel('Show mystery hints').uncheck()
  await p.locator('#resume').tap()
  await expect(p.locator('#task')).toBeHidden()
  await expect(game).toHaveAttribute('data-x',start!)
  await p.screenshot({path:'evidence/scent/large.png'})
  await headTo(p,45)
  await expect(p.locator('#cue')).toContainText('Getting stronger')
  await headTo(p,116)
  await expect(p.locator('#cue')).toContainText('Fading')
  await expect(game).toHaveAttribute('data-pose','tilt')
  await p.locator('#sniff').tap()
  await expect(game).toHaveAttribute('data-facing','1')
  await headTo(p,30)
  await expect(p.locator('#cue')).toContainText('Getting stronger')
  for(const [action,mood] of [['call','celebrate'],['pet','cuddle'],['play','chase']]){
    await p.locator('[data-action='+action+']').tap()
    await expect(game).toHaveAttribute('data-mood',mood)
    await expect(game).toHaveAttribute('data-mood','trail',{timeout:10000})
  }
  await p.setViewportSize({width:844,height:390})
  await p.locator('#pause').tap()
  await p.getByLabel('Show mystery hints').check()
  await p.locator('#resume').tap()
  await p.screenshot({path:'evidence/scent/landscape.png'})
  await p.getByRole('button',{name:'Guide me'}).tap()
  await talk(p,'Jun')
  await expect(p.locator('#speaker')).toHaveText('Kuya Jun')
  await p.close()
})

test('fullscreen enters and exits with the game controls',async({page:p})=>{
  await p.setViewportSize({width:390,height:844})
  await p.goto('/?inspect')
  await p.waitForSelector('[data-step=meet]')
  await p.getByRole('button',{name:'Fullscreen',exact:true}).click()
  await p.waitForFunction(()=>document.fullscreenElement===document.documentElement)
  await p.getByRole('button',{name:'Exit fullscreen'}).click()
  await p.waitForFunction(()=>!document.fullscreenElement)
  await expect(p.locator('#fullscreen')).toHaveAttribute('aria-pressed','false')
})
