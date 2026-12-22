import {test,expect} from '@playwright/test'

test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})

test('joystick walk to the fork, hold and use a second finger for Sniff',async({page:p})=>{
  await p.goto('/?inspect')
  await p.waitForSelector('[data-step=meet]')
  const center=async(selector:string,id:number)=>{
    const b=(await p.locator(selector).boundingBox())!
    return {id,x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const stick=await center('#stick',1)
  const session=await p.context().newCDPSession(p)
  const touch=(type:'touchStart'|'touchEnd',...touchPoints:typeof stick[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const left={...stick,x:stick.x-28}
  await touch('touchStart',{...stick,y:stick.y+28})
  await p.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#game')!.dataset.y)>265)
  await touch('touchEnd')
  await touch('touchStart',left)
  await p.waitForFunction(()=>Number(document.querySelector<HTMLElement>('#game')!.dataset.x)<155)
  await touch('touchEnd')
  await p.locator('#talk').tap()
  await p.getByText('Where did you last see it?').tap()
  await p.getByText('Let Bantay smell it').tap()
  await p.locator('#sniff').waitFor()
  await expect(p.locator('#sniff')).toHaveCSS('touch-action','none')
  const sniff=await center('#sniff',2)
  await touch('touchStart',stick)
  await touch('touchStart',stick,sniff)
  await touch('touchEnd')
  await expect(p.locator('#cue')).toContainText('Flowers')
  await expect(p.locator('#game')).toHaveAttribute('data-pose','sniff')
  await touch('touchStart',left)
  await expect(p.locator('#cue')).toContainText('Smoke · Getting stronger')
  await touch('touchEnd')
  await p.waitForTimeout(150)
  const x=await p.locator('#game').getAttribute('data-x')
  await p.waitForTimeout(350)
  expect(await p.locator('#game').getAttribute('data-x')).toBe(x)
  expect(await p.evaluate(()=>visualViewport!.scale)).toBe(1)
})

test('an embedded browser denying fullscreen shows help and keeps the game usable',async({page})=>{
  await page.goto('/')
  await page.setContent('<iframe width="390" height="780" allow="fullscreen \'none\'" src="/?inspect"></iframe>')
  const frame=page.frameLocator('iframe')
  await frame.locator('#game[data-step]').waitFor()
  await frame.locator('#fullscreen').tap()
  await expect(frame.locator('#speech')).toContainText('Add to Home Screen')
  await frame.locator('#resume').tap()
  await frame.locator('#pause').tap()
  await frame.locator('#effects').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(frame.locator('#effects')).toHaveValue('53')
  await frame.locator('#resume').tap()
  await expect(frame.locator('dialog')).not.toBeVisible()
})
