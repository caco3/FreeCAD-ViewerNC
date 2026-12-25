<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Tests\Unit;

use OCA\CADViewer3D\Service\AppSettings;
use OCA\CADViewer3D\Settings\AdminForm;
use OCP\IAppConfig;
use OCP\IL10N;
use PHPUnit\Framework\TestCase;

class AppSettingsTest extends TestCase {
	/** @param array<string, string> $stored */
	private function settings(array $stored): array {
		$config = $this->createMock(IAppConfig::class);
		$config->method('getValueString')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => $stored[$key] ?? $default,
		);
		return (new AppSettings($config))->all();
	}

	public function testEverythingIsOnAtFirst(): void {
		$this->assertSame(['fcstd' => true, 'step' => true, 'stl' => true, '3mf' => true, 'cache' => true], $this->settings([]));
	}

	public function testAnEmptyBoxSwitchesOff(): void {
		$this->assertSame(
			['fcstd' => true, 'step' => false, 'stl' => false, '3mf' => true, 'cache' => false],
			$this->settings(['types_fcstd' => '1', 'types_step' => '', 'types_stl' => '0', 'cache' => 'false']),
		);
	}

	public function testTheFormHasABoxForEverySetting(): void {
		$l10n = $this->createMock(IL10N::class);
		$l10n->method('t')->willReturnArgument(0);
		$fields = (new AdminForm($l10n))->getSchema()['fields'];
		$this->assertSame(array_values(AppSettings::KEYS), array_column($fields, 'id'));
	}
}
