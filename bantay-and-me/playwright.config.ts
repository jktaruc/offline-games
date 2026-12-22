import {defineConfig} from '@playwright/test'
export default defineConfig({
 testMatch:'tests/*.spec.ts',workers:1,timeout:65000,
 webServer:{command:'python -m http.server 4173 --bind 127.0.0.1 --directory ../bantay-and-me-scent',port:4173,stderr:'ignore'},
 use:{baseURL:'http://127.0.0.1:4173',launchOptions:{executablePath:process.env.CHROME || '/usr/bin/chromium'}}
})
