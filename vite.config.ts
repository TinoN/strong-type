import { defineConfig } from 'vite'

// Even small sprites need same-origin URLs under the site's image policy.
export default defineConfig({ build: { assetsInlineLimit: 0 } })
