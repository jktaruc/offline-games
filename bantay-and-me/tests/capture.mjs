import {chromium} from '@playwright/test'
import {spawn} from 'node:child_process'
import {writeFileSync,mkdirSync,mkdtempSync} from 'node:fs'
import {once} from 'node:events'
const before=process.argv.includes('--before')
const dir='evidence/scent/'
mkdirSync('test-results',{recursive:true})
const server=spawn('python',['-m','http.server','4168','--bind','127.0.0.1','--directory',before?'.':'../bantay-and-me-scent'],{stdio:'ignore'})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
try {
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 await p.goto('http://127.0.0.1:4168/?inspect')
 await p.waitForSelector('[data-step=meet]')
 const walk=async(key,axis,target,sign)=>{
   await p.keyboard.down(key)
   await p.waitForFunction(({axis,target,sign})=>sign*(+document.querySelector('#game').dataset[axis]-target)>=0,{axis,target,sign})
   await p.keyboard.up(key)
 }
 await walk('ArrowDown','y',298,1)
 await walk('ArrowLeft','x',152,-1)
 await p.locator('#talk').tap()
 await p.getByText('Where did you last see it?').tap()
 await p.getByText('Let Bantay smell it').tap()
 await p.waitForSelector('[data-pose=sniff]')
 if(before){
   await p.locator('#task').tap()
   await p.getByText('Two scents').waitFor()
   await p.screenshot({path:dir+'before.png'})
 }else{
   await p.locator('#sniff').waitFor()
   await p.waitForTimeout(450)
   await p.screenshot({path:dir+'after.png'})
   const tmp=mkdtempSync('test-results/clip-')
   const session=await p.context().newCDPSession(p)
   const frames=[]
   session.on('Page.screencastFrame',e=>{
     void session.send('Page.screencastFrameAck',{sessionId:e.sessionId})
     const file=frames.length+'.jpg'
     writeFileSync(tmp+'/'+file,Buffer.from(e.data,'base64'))
     frames.push({file,time:e.metadata.timestamp})
   })
   await session.send('Page.startScreencast',{format:'jpeg',quality:95,everyNthFrame:2})
   await p.waitForTimeout(970)
   await walk('ArrowLeft','x',68,-1)
   await p.waitForTimeout(1080)
   await p.screenshot({path:dir+'stronger.png'})
   await walk('ArrowRight','x',103,1)
   await p.waitForTimeout(820)
   await p.screenshot({path:dir+'fading.png'})
   await walk('ArrowLeft','x',-169,-1)
   await p.waitForTimeout(1200)
   await p.screenshot({path:dir+'cart.png'})
   await session.send('Page.stopScreencast')
   const playlist=frames.map(({file,time},i)=>'file '+file+'\nduration '+((frames[i+1]?.time??time+.1)-time)).join('\n')
   writeFileSync(tmp+'/frames.txt',playlist)
   const encoder=spawn('ffmpeg',['-loglevel','error','-y','-f','concat','-i',tmp+'/frames.txt','-vf','fps=24','-pix_fmt','yuv420p','-c:v','libx264','-crf','18','-movflags','+faststart',dir+'trail.mp4'],{stdio:'inherit'})
   if((await once(encoder,'exit'))[0]!==0)throw Error('Encoding failed')
   console.log(frames.length,'frames captured')
 }
}finally{await browser.close();server.kill()}
