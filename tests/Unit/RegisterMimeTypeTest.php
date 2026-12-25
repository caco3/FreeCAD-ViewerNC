<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Tests\Unit;

use OCA\CADViewer3D\Migration\RegisterMimeType;
use OCP\Files\IMimeTypeLoader;
use OCP\Migration\IOutput;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

class RegisterMimeTypeTest extends TestCase {
	private string $dir;
	private IMimeTypeLoader&MockObject $loader;
	private IOutput&MockObject $output;
	private RegisterMimeType $step;

	protected function setUp(): void {
		$this->dir = sys_get_temp_dir() . '/cadviewer3d-test-' . bin2hex(random_bytes(4)) . '/';
		mkdir($this->dir);
		\OC::$configDir = $this->dir;
		$this->loader = $this->createMock(IMimeTypeLoader::class);
		$this->output = $this->createMock(IOutput::class);
		$this->step = new RegisterMimeType($this->loader, $this->createMock(LoggerInterface::class));
	}

	protected function tearDown(): void {
		@unlink($this->dir . 'mimetypemapping.json');
		@rmdir($this->dir);
	}

	private function mapping(): array {
		return json_decode(file_get_contents($this->dir . 'mimetypemapping.json'), true);
	}

	public function testCreatesTheMappingAndUpdatesExistingFiles(): void {
		$updated = [];
		$this->loader->method('getId')->willReturnCallback(static fn (string $type): int => strlen($type));
		$this->loader->method('updateFilecache')->willReturnCallback(static function (string $extension, int $id) use (&$updated): int {
			$updated[$extension] = $id;
			return 1;
		});
		$this->step->run($this->output);
		$this->assertSame(['fcstd' => ['application/x-extension-fcstd'], 'step' => ['model/step'], 'stp' => ['model/step'], 'stl' => ['model/stl'], '3mf' => ['model/3mf']], $this->mapping());
		$this->assertSame(['fcstd' => 29, 'step' => 10, 'stp' => 10, 'stl' => 9, '3mf' => 9], $updated);
	}

	public function testKeepsTheAdminsOtherEntries(): void {
		file_put_contents($this->dir . 'mimetypemapping.json', '{"xyz": ["application/x-xyz"], "fcstd": ["application/octet-stream"]}');
		$this->step->run($this->output);
		$this->assertSame(['xyz' => ['application/x-xyz']] + ['fcstd' => ['application/x-extension-fcstd'], 'step' => ['model/step'], 'stp' => ['model/step'], 'stl' => ['model/stl'], '3mf' => ['model/3mf']], $this->mapping());
	}

	public function testATypeChosenByOthersForStlStays(): void {
		file_put_contents($this->dir . 'mimetypemapping.json', '{"stl": ["application/sla"]}');
		$updated = [];
		$this->loader->method('updateFilecache')->willReturnCallback(static function (string $extension) use (&$updated): int {
			$updated[] = $extension;
			return 0;
		});
		$this->step->run($this->output);
		$this->assertSame(['application/sla'], $this->mapping()['stl']);
		$this->assertSame(['fcstd', 'step', 'stp', '3mf'], $updated);
	}

	public function testRunningTwiceChangesNothing(): void {
		$this->step->run($this->output);
		$first = file_get_contents($this->dir . 'mimetypemapping.json');
		$this->step->run($this->output);
		$this->assertSame($first, file_get_contents($this->dir . 'mimetypemapping.json'));
	}

	public function testInvalidJsonIsLeftAloneAndReported(): void {
		file_put_contents($this->dir . 'mimetypemapping.json', '{broken');
		$this->output->expects($this->once())->method('warning');
		$this->loader->expects($this->never())->method('updateFilecache');
		$this->step->run($this->output);
		$this->assertSame('{broken', file_get_contents($this->dir . 'mimetypemapping.json'));
	}

	public function testUnwritableConfigIsReported(): void {
		\OC::$configDir = $this->dir . 'missing/';
		$this->output->expects($this->once())->method('warning');
		$this->loader->expects($this->never())->method('updateFilecache');
		$this->step->run($this->output);
	}
}
