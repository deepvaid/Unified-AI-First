import './storeMaker/frameSandbox'
import { createApp } from 'vue'
import App from './App.vue'
import { registerPlugins } from './plugins'
import router from './router'
import { recoverFromStaleChunks } from './router/staleChunk'
import './styles/app-styles'
import { initAppTheme } from './composables/useAppTheme'
import { useToast } from './composables/useToast'

const app = createApp(App)

app.config.errorHandler = (err, _instance, info) => {
  console.error('[Vue Error]', err, info)
}

if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    if (event.message?.includes('ResizeObserver loop')) return
    console.error('[Window Error]', event.error ?? event.message)
  })
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[Unhandled Promise Rejection]', event.reason)
  })
}

recoverFromStaleChunks(router, (what) => {
  if (what === 'gone') useToast().error('This page couldn’t load. Refresh to try again, or go back.', { title: 'Something went wrong' })
  else if (what === 'offline') useToast().warning('Try again once you’re connected. Nothing on this page was lost.', { title: 'You’re offline' })
  else useToast().warning('A part of this page couldn’t load. Save your work, then refresh the page.', { title: 'Something is missing' })
})

registerPlugins(app)

initAppTheme()
// The replica of the current live app (/current) and the partner portal draw their own shell. Mounting
// before the first route resolves would paint this app's sidebar and bar first, so wait for it there.
// A first page that cannot load mounts too: the message about it shows in the app.
const { pathname } = window.location
if (pathname.startsWith('/current') || router.resolve(pathname).meta.partnerPortal) void router.isReady().catch(() => {}).then(() => app.mount('#app'))
else app.mount('#app')
