import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './style.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { installGlobalErrorHandlers } from './lib/globalErrors'

const app = createApp(App)

installGlobalErrorHandlers(app)
app.use(router)

app.mount('#app')
