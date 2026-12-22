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
for(const foodFirst of [true,false])test('two trails, mistaken guess, joint discovery and free roam '+(foodFirst?'food':'porch'),async({page:p})=>{
 test.setTimeout(130000)
 await p.setViewportSize({width:390,height:844})
 await p.goto('/?inspect')
 await p.waitForSelector('[data-step=meet]')
 const choice=async(name:string)=>p.getByRole('button',{name,exact:true}).click()
 const go=async(name:string)=>{
   await p.locator('#task').click()
   await p.locator('#talk').filter({hasText:name}).waitFor()
   await p.locator('#talk').click()
 }
 await go('Mila')
 await choice('Where did you last see it?')
 await choice('Let Bantay smell it')
 await p.waitForSelector('[data-pose=sniff]')
 await p.screenshot({path:'evidence/scent.png'})
 await p.locator('#task').click()
 await p.screenshot({path:'evidence/decision.png'})
 await choice(foodFirst?'← Smoke · barbecue cart':'Flowers · Lola’s porch →')
 const bbq=async()=>{
 await go('Jun')
 await choice('Check the blue strip')
 await choice('Record the paw prints')
 }
 const porch=async()=>{
 await go('Lola')
 await choice('Look beside the pots')
 await choice('Sketch the tracks')
 }
 if(foodFirst){await bbq();await porch()}
 else {await porch();await bbq();await p.locator('#task').click();await p.locator('#talk').filter({hasText:'Lola'}).waitFor()}
 await p.locator('#task').click()
 await choice('A bird flew off with it')
 await choice('Look again')
 await choice('A kitten dragged it here')
 await p.waitForSelector('[data-pose=dig]')
 await p.locator('#task').click()
 await choice('Lift the lid together')
 await choice('Back to the lane')
 await p.waitForSelector("[data-step=return]")
 await p.screenshot({path:'evidence/kitten.png'})
 await go('Mila')
 await choice('Offer a high five')
 await p.waitForSelector('[data-step=free]')
 await expect(p.locator('#task')).toBeHidden()
 await p.locator('#pause').click()
 await choice('High five')
 await p.waitForSelector('[data-pose=paw]')
 await p.reload()
 await p.waitForSelector('[data-step=free]')
 await p.locator('#book').click()
 await expect(p.locator('#memories')).toContainText('The Missing Slipper')
})
