import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'
export default defineConfig({
  base:'./', publicDir:'../public',
  server:{fs:{allow:['..']}},
  plugins:[{
    name:'ronin-development-input',apply:'serve',
    transformIndexHtml(html){
      const registry=JSON.parse(readFileSync('../tools/mobile-touch-targets.json','utf8'))
      const config=JSON.stringify(registry['bantay-and-me-scent/index.html'])
      const js=readFileSync('../shared/ronin-mobile-input.js','utf8')
      return html.replace('</head>',()=>'<script type="application/json" id="ronin-touch-config">'+config+'</script><script>'+js+'</script></head>')
    }
  }],
  build:{outDir:'../dist',emptyOutDir:true,chunkSizeWarningLimit:1600}
})
