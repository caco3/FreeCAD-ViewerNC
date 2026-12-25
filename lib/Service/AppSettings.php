<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Service;

use OCA\CADViewer3D\AppInfo\Application;
use OCP\IAppConfig;

/** What the administrator has chosen on the settings page */
class AppSettings {
	/** The switches, all on unless switched off: name in the browser => name in the app's config */
	public const KEYS = ['fcstd' => 'types_fcstd', 'step' => 'types_step', 'stl' => 'types_stl', '3mf' => 'types_3mf', 'cache' => 'cache'];

	public function __construct(
		private IAppConfig $appConfig,
	) {
	}

	/** @return array<string, bool> */
	public function all(): array {
		return array_map(
			// the settings page stores a ticked box as "1" and an empty one as ""
			fn (string $key): bool => !in_array($this->appConfig->getValueString(Application::APP_ID, $key, '1'), ['', '0', 'false'], true),
			self::KEYS,
		);
	}
}
