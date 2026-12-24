<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\FreeCADViewerNC\Preview;

use OCP\Files\File;
use OCP\Files\FileInfo;
use OCP\IImage;
use OCP\Image;
use OCP\ITempManager;
use OCP\Preview\IProviderV2;
use Psr\Log\LoggerInterface;

/**
 * Thumbnail of a FreeCAD file: the picture FreeCAD stores in the file itself (thumbnails/Thumbnail.png),
 * as the preview of the file list. Files saved without a GUI (FreeCAD command line) have none.
 */
class FcstdPreview implements IProviderV2 {
	private const THUMBNAIL = 'thumbnails/Thumbnail.png';
	/** Larger files are not opened here: reading a zip needs a local copy. */
	private const MAX_SIZE = 256 * 1024 * 1024;
	/** FreeCAD stores a small picture; a larger entry is not read into memory. */
	public const MAX_THUMBNAIL_SIZE = 5 * 1024 * 1024;

	public function __construct(
		private ITempManager $tempManager,
		private LoggerInterface $logger,
	) {
	}

	#[\Override]
	public function getMimeType(): string {
		return '/^application\/x-extension-fcstd$/';
	}

	#[\Override]
	public function isAvailable(FileInfo $file): bool {
		return $file->getSize() > 0 && $file->getSize() <= self::MAX_SIZE && class_exists(\ZipArchive::class);
	}

	/**
	 * The PNG stored in a .FCStd file (a zip), or null when there is none or the file is no zip.
	 */
	public static function thumbnailPng(string $path): ?string {
		$zip = new \ZipArchive();
		if ($zip->open($path, \ZipArchive::RDONLY) !== true) {
			return null;
		}
		// The size is checked first: a small file can declare a huge entry (zip bomb).
		$entry = $zip->statName(self::THUMBNAIL);
		$png = $entry !== false && $entry['size'] <= self::MAX_THUMBNAIL_SIZE ? $zip->getFromName(self::THUMBNAIL) : false;
		$zip->close();
		return is_string($png) && str_starts_with($png, "\x89PNG") ? $png : null;
	}

	#[\Override]
	public function getThumbnail(File $file, int $maxX, int $maxY): ?IImage {
		try {
			$path = $this->localPath($file);
			if ($path === null) {
				return null;
			}

			$png = self::thumbnailPng($path);
			if ($png === null) {
				return null;
			}
			$image = new Image();
			$image->loadFromData($png);
			if (!$image->valid()) {
				return null;
			}
			$image->scaleDownToFit($maxX, $maxY);
			return $image;
		} catch (\Throwable $e) {
			$this->logger->debug('FreeCAD thumbnail failed: ' . $e->getMessage(), ['app' => 'freecadviewernc']);
			return null;
		} finally {
			$this->tempManager->clean();
		}
	}

	/**
	 * A path ZipArchive can read: the file itself on local, unencrypted storage, otherwise a temporary copy
	 * (object storage, external storage, encryption).
	 */
	public function localPath(File $file): ?string {
		if (!$file->isEncrypted() && $file->getStorage()->isLocal()) {
			$path = $file->getStorage()->getLocalFile($file->getInternalPath());
			return $path === false ? null : $path;
		}
		$tmp = $this->tempManager->getTemporaryFile('.zip');
		$in = $file->fopen('r');
		$out = $tmp === false ? false : fopen($tmp, 'wb');
		if ($tmp === false || $in === false || $out === false) {
			return null;
		}
		stream_copy_to_stream($in, $out);
		fclose($in);
		fclose($out);
		return $tmp;
	}
}
