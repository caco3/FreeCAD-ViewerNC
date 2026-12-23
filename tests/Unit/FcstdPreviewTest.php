<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\FreeCADViewerNC\Tests\Unit;

use OCA\FreeCADViewerNC\Preview\FcstdPreview;
use PHPUnit\Framework\TestCase;

class FcstdPreviewTest extends TestCase {
	private const FIXTURES = __DIR__ . '/../fixtures/';

	public function testThumbnailFromTheFile(): void {
		$png = FcstdPreview::thumbnailPng(self::FIXTURES . 'demo.FCStd');
		$this->assertNotNull($png);
		$this->assertStringStartsWith("\x89PNG", $png);
		[$width, $height] = getimagesizefromstring($png);
		$this->assertSame([64, 64], [$width, $height]);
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
