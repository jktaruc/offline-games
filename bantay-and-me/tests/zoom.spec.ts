import {test,expect} from '@playwright/test'

test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
test('gameplay suppresses pinch and rapid zoom while menus retain native gestures',async({page})=>{
  await page.goto('/?inspect')
  await page.waitForSelector('[data-mood]')
  for(const selector of ['canvas','#stick','#hud button[data-action=play]','#task','#pause']){
    const target=page.locator(selector)
    await expect(target).toHaveCSS('touch-action','none')
    expect(await target.evaluate(node=>{
      const options={bubbles:true,cancelable:true}
      return [
        new WheelEvent('wheel',{...options,ctrlKey:true}),
        new MouseEvent('dblclick',options),
        new Event('gesturestart',options),
        new MouseEvent('contextmenu',options)
      ].every(event=>!node.dispatchEvent(event))
    })).toBe(true)
  }
  const session=await page.context().newCDPSession(page)
  const points=(gap:number)=>[1,2].map(id=>({id,x:195+(id===1?-gap:gap),y:370}))
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(20)})
  for(let gap=30;gap<=150;gap+=20)
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(gap)})
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await page.touchscreen.tap(155,355)
  await page.touchscreen.tap(155,355)
  await page.waitForTimeout(350)
  expect(await page.evaluate(()=>visualViewport!.scale)).toBe(1)
  await page.locator('#pause').tap()
  await expect(page.locator('dialog')).toHaveCSS('touch-action','auto')
  expect(await page.locator('dialog').evaluate(d=>d.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,cancelable:true,bubbles:true})))).toBe(true)
})
