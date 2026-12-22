import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {once} from 'node:events'

test('the release and preview keep independent saves, preferences and offline caches',async({page,context})=>{
  test.setTimeout(85000)
  const server=spawn('python',['-u','-m','http.server','0','--bind','127.0.0.1','--directory','..'],{stdio:['ignore','pipe','ignore']})
  try{
    const [ready]=await once(server.stdout,'data')
    const port=String(ready).match(/port (\d+)/)![1]
    const origin='http://127.0.0.1:'+port
    const game=page.locator('#game')
    const visit=async(path:string)=>{
      await page.goto(origin+path+'?inspect')
      await page.waitForSelector('[data-step]')
      await page.waitForFunction(path=>navigator.serviceWorker.controller?.scriptURL===location.origin+path+'sw.js',path)
    }
    const release='/bantay-and-me/',preview='/bantay-and-me-scent/'
    await visit(release)
    await page.locator('#pause').click()
    await page.getByLabel('Larger text').check()
    await page.locator('#resume').click()
    await page.locator('#task').click()
    await page.locator('#talk').click()
    await page.getByText('Where did you last see it?').click()
    await page.getByText('Let Bantay smell it').click()
    await page.waitForSelector('[data-step=reference]')
    await visit(preview)
    await expect(game).toHaveAttribute('data-step','meet')
    await expect(page.locator('#big')).not.toBeChecked()
    await context.setOffline(true)
    await visit(release)
    await expect(page.locator('#big')).toBeChecked()
    await expect(game).toHaveAttribute('data-step','reference')
    await visit(preview)
    await expect(game).toHaveAttribute('data-step','meet')
    await expect(page.locator('#big')).not.toBeChecked()
  }finally{server.kill()}
})
