import type { App } from 'vue'
import vuetify from './vuetify'
import router from '../router'
import { createPinia } from 'pinia'
import { installMenuEnterKey } from './menuEnterKey'

export function registerPlugins (app: App) {
  installMenuEnterKey()
  app
    .use(vuetify)
    .use(createPinia())
    .use(router)
}
