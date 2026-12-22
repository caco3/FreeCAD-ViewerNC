// SPDX-License-Identifier: AGPL-3.0-or-later

import { createAppConfig } from '@nextcloud/vite-config'

const appName = 'fcstdviewer'

export default createAppConfig({
	main: 'src/main.js',
}, {
	appName,
	inlineCSS: true,
})
