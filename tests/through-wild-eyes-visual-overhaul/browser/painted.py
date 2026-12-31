"""Repeat the WebKit run with a readback barrier on captured frames only."""
from io import BytesIO
from PIL import Image

# The pilot has stopped the animation loop. In WebKit the compositor can still
# be between the resize/clear and the first presented WebGL surface. Repaint
# the same scene, without advancing the game or replacing the canvas.
def capture(page, path):
    samples=[]
    for attempt in range(4):
        record=page.evaluate("""() => new Promise(resolve => requestAnimationFrame(()=>{
          const g=window.__twe, gl=g.renderer.getContext(), t=g.t;
          g.W.render(0);
          const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
          const data=new Uint8Array(4*w*h);
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
          let colours=new Set();
          for(let i=0;i<data.length;i+=4*73)
            colours.add((data[i]<<16)+(data[i+1]<<8)+data[i+2]);
          resolve({colours:colours.size,valid:!gl.isContextLost(),sameTime:g.t===t,width:w,height:h});
        }))""")
        page.wait_for_timeout(500)
        png=page.screenshot()
        img=Image.open(BytesIO(png))
        w,h=img.size
        colours=img.crop((0,int(h*.3),w,int(h*.61))).getcolors(w*h)
        record['dominantFraction']=round(max(n for n,c in colours)/sum(n for n,c in colours),4)
        samples.append(record)
        assert record['sameTime'] and record['valid'] and record['colours']>100, record
        if record['dominantFraction']<.8:
            path.write_bytes(png)
            return samples
    raise AssertionError((path.name,samples))
