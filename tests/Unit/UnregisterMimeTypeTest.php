<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Tests\Unit;

use OCA\CADViewer3D\Migration\UnregisterMimeType;
use OCP\Files\IMimeTypeLoader;
use OCP\Migration\IOutput;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

class UnregisterMimeTypeTest extends TestCase {
	private string $dir;
	private string $file;
	private IMimeTypeLoader&MockObject $loader;
	private UnregisterMimeType $step;

	protected function setUp(): void {
		$this->dir = sys_get_temp_dir() . '/cadviewer3d-test-' . bin2hex(random_bytes(4)) . '/';
		mkdir($this->dir);
		$this->file = $this->dir . 'mimetypemapping.json';
		\OC::$configDir = $this->dir;
		$this->loader = $this->createMock(IMimeTypeLoader::class);
		$this->step = new UnregisterMimeType($this->loader, $this->createMock(LoggerInterface::class));
	}

	protected function tearDown(): void {
		@unlink($this->file);
		@rmdir($this->dir);
	}

	public function testRemovesOnlyTheAppsEntryAndResetsTheFiles(): void {
		file_put_contents($this->file, '{"xyz": ["application/x-xyz"], "fcstd": ["application/x-extension-fcstd"]}');
		$this->loader->method('getId')->with('application/octet-stream')->willReturn(7);
		$this->loader->expects($this->once())->method('updateFilecache')->with('fcstd', 7);
		$this->step->run($this->createMock(IOutput::class));
		$this->assertSame(['xyz' => ['application/x-xyz']], json_decode(file_get_contents($this->file), true));
	}

	public function testRemovesStepAndStlButNotWhatOthersChose(): void {
		file_put_contents($this->file, '{"step": ["model/step"], "stp": ["model/step"], "stl": ["application/sla"]}');
		$this->loader->expects($this->exactly(2))->method('updateFilecache');
		$this->step->run($this->createMock(IOutput::class));
		$this->assertSame(['stl' => ['application/sla']], json_decode(file_get_contents($this->file), true));
	}

	public function testAnEmptyMappingStaysAnObject(): void {
		file_put_contents($this->file, '{"fcstd": ["application/x-extension-fcstd"]}');
		$this->step->run($this->createMock(IOutput::class));
		$this->assertSame("{}\n", file_get_contents($this->file));
	}

	public function testAnotherTypeChosenByTheAdminIsKept(): void {
		file_put_contents($this->file, '{"fcstd": ["application/zip"]}');
		$this->loader->expects($this->never())->method('updateFilecache');
		$this->step->run($this->createMock(IOutput::class));
		$this->assertSame('{"fcstd": ["application/zip"]}', file_get_contents($this->file));
	}

	public function testNothingToDoWithoutMapping(): void {
		$this->loader->expects($this->never())->method('updateFilecache');
		$this->step->run($this->createMock(IOutput::class));
		$this->assertFileDoesNotExist($this->file);
	}
}
