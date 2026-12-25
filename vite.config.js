// SPDX-License-Identifier: AGPL-3.0-or-later

import { createAppConfig } from '@nextcloud/vite-config'
import { fileURLToPath } from 'node:url'

const appName = 'cadviewer3d'

export default createAppConfig({
	main: 'src/main.js',
	logout: 'src/logout.js',
}, {
	appName,
	inlineCSS: true,
	config: {
		resolve: {
			// fcstd-js lives outside this project (a linked folder): the Node polyfill shims that the build
			// injects into its dependencies must come from here, not from the library's own node_modules.
			alias: {
				'vite-plugin-node-polyfills/shims': fileURLToPath(new URL('./node_modules/vite-plugin-node-polyfills/shims', import.meta.url)),
			},
		},
	},
})
