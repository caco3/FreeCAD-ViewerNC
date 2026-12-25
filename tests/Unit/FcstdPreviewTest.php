<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Tests\Unit;

use OCA\CADViewer3D\Preview\FcstdPreview;
use OCP\Files\File;
use OCP\Files\Storage\IStorage;
use OCP\ITempManager;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

class FcstdPreviewTest extends TestCase {
	private const FIXTURES = __DIR__ . '/../fixtures/';

	public function testThumbnailFromTheFile(): void {
		$png = FcstdPreview::thumbnailPng(self::FIXTURES . 'demo.FCStd');
		$this->assertNotNull($png);
		$this->assertStringStartsWith("\x89PNG", $png);
		[$width, $height] = getimagesizefromstring($png);
		$this->assertSame([64, 64], [$width, $height]);
	}

	public function testThumbnailOfA3mfFile(): void {
		$png = FcstdPreview::thumbnailPng(self::FIXTURES . 'blocks.3mf');
		$this->assertNotNull($png);
		$this->assertSame([64, 64], array_slice(getimagesizefromstring($png), 0, 2));
	}

	public function testThePictureNamedByA3mfFileOrWhereSlicersPutIt(): void {
		$png = FcstdPreview::thumbnailPng(self::FIXTURES . 'demo.FCStd');
		foreach ([
			['_rels/.rels' => '<Relationships><Relationship Type="x/metadata/thumbnail" Target="/Other/picture.png"/></Relationships>', 'Other/picture.png' => $png],
			['Metadata/plate_1.png' => $png],
		] as $entries) {
			$path = tempnam(sys_get_temp_dir(), '3mf');
			$zip = new \ZipArchive();
			$zip->open($path, \ZipArchive::OVERWRITE);
			foreach ($entries as $name => $content) {
				$zip->addFromString($name, $content);
			}
			$zip->close();
			try {
				$this->assertSame($png, FcstdPreview::thumbnailPng($path));
			} finally {
				unlink($path);
			}
		}
	}

	public function testNoThumbnailWhenTheFileHasNone(): void {
		$this->assertNull(FcstdPreview::thumbnailPng(self::FIXTURES . 'nothumb.FCStd'));
	}

	public function testNoThumbnailWhenTheFileIsNoZip(): void {
		$this->assertNull(FcstdPreview::thumbnailPng(self::FIXTURES . 'broken.FCStd'));
		$this->assertNull(FcstdPreview::thumbnailPng(self::FIXTURES . 'does-not-exist.FCStd'));
	}

	public function testAnOversizedPictureIsNotRead(): void {
		$path = tempnam(sys_get_temp_dir(), 'fcstd');
		$zip = new \ZipArchive();
		$zip->open($path, \ZipArchive::OVERWRITE);
		// zeros compress well: a few kilobytes on disk
		$zip->addFromString('thumbnails/Thumbnail.png', "\x89PNG" . str_repeat("\0", FcstdPreview::MAX_THUMBNAIL_SIZE));
		$zip->close();
		try {
			$this->assertNull(FcstdPreview::thumbnailPng($path));
		} finally {
			unlink($path);
		}
	}

	private function preview(string $tmp = ''): FcstdPreview {
		$temp = $this->createMock(ITempManager::class);
		$temp->method('getTemporaryFile')->willReturn($tmp);
		return new FcstdPreview($temp, $this->createMock(LoggerInterface::class));
	}

	private function file(bool $local, bool $encrypted = false): File {
		$storage = $this->createMock(IStorage::class);
		$storage->method('isLocal')->willReturn($local);
		$storage->method('getLocalFile')->willReturn('/data/demo.FCStd');
		$file = $this->createMock(File::class);
		$file->method('getStorage')->willReturn($storage);
		$file->method('isEncrypted')->willReturn($encrypted);
		$file->method('getInternalPath')->willReturn('files/demo.FCStd');
		$file->method('fopen')->willReturnCallback(fn () => fopen(self::FIXTURES . 'demo.FCStd', 'rb'));
		return $file;
	}

	public function testALocalFileIsReadWhereItIs(): void {
		$this->assertSame('/data/demo.FCStd', $this->preview()->localPath($this->file(true)));
	}

	public function testRemoteAndEncryptedFilesAreCopied(): void {
		foreach ([$this->file(false), $this->file(true, true)] as $file) {
			$tmp = tempnam(sys_get_temp_dir(), 'fcstd');
			try {
				$this->assertSame($tmp, $this->preview($tmp)->localPath($file));
				$this->assertFileEquals(self::FIXTURES . 'demo.FCStd', $tmp);
			} finally {
				unlink($tmp);
			}
		}
	}

	public function testOnlyAPngIsAccepted(): void {
		$path = tempnam(sys_get_temp_dir(), 'fcstd');
		$zip = new \ZipArchive();
		$zip->open($path, \ZipArchive::OVERWRITE);
		$zip->addFromString('thumbnails/Thumbnail.png', '<?php echo "not a picture";');
		$zip->close();
		try {
			$this->assertNull(FcstdPreview::thumbnailPng($path));
		} finally {
			unlink($path);
		}
	}
}
