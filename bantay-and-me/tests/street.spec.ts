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
