import {defineConfig, devices} from '@playwright/test'

export default defineConfig({
  testDir:'e2e',
  use:{baseURL:'http://127.0.0.1:4173',reducedMotion:'reduce'},
  webServer:{command:'npm run dev',url:'http://127.0.0.1:4173',reuseExistingServer:true},
  projects:[
    {name:'mobile',use:{...devices['Pixel 7']}},
    {name:'tablet',use:{...devices['iPad Mini'],defaultBrowserType:'chromium'}},
  ],
})
