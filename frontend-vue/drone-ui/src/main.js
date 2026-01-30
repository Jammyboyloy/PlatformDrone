import './assets/main.css'
import './assets/bootstrap/css/bootstrap.css'
import './assets/bootstrap/css/theme.css'
import './assets/bootstrap/js/bootstrap.bundle.min.js'
import './assets/bootstrap/icons/bootstrap-icons.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
