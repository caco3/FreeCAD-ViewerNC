<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Preview;

use OCP\Files\File;
use OCP\Files\FileInfo;
use OCP\IImage;
use OCP\Image;
use OCP\ITempManager;
use OCP\Preview\IProviderV2;
use Psr\Log\LoggerInterface;

/**
 * Thumbnail of a FreeCAD or 3MF file: the picture stored in the file itself, as the preview of the file list.
 * FreeCAD files saved without a GUI (command line) have none, and neither have many 3MF files.
 */
class FcstdPreview implements IProviderV2 {
	private const THUMBNAIL = 'thumbnails/Thumbnail.png';
	/** Where slicers put the picture in a 3MF file without naming it */
	private const THUMBNAILS_3MF = ['Metadata/thumbnail.png', 'Metadata/plate_1.png'];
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
		return '/^(application\/x-extension-fcstd|model\/3mf)$/';
	}

	#[\Override]
	public function isAvailable(FileInfo $file): bool {
		return $file->getSize() > 0 && $file->getSize() <= self::MAX_SIZE && class_exists(\ZipArchive::class);
	}

	/**
	 * The PNG stored in a .FCStd or .3mf file (both zips), or null when there is none or the file is no zip.
	 */
	public static function thumbnailPng(string $path): ?string {
		$zip = new \ZipArchive();
		if ($zip->open($path, \ZipArchive::RDONLY) !== true) {
			return null;
		}
		$png = null;
		foreach ([self::THUMBNAIL, self::namedThumbnail($zip), ...self::THUMBNAILS_3MF] as $name) {
			$data = $name === null ? null : self::entry($zip, $name);
			if ($data !== null && str_starts_with($data, "\x89PNG")) {
				$png = $data;
				break;
			}
		}
		$zip->close();
		return $png;
	}

	/** The content of a small entry; the size is checked first: a small file can declare a huge one (zip bomb) */
	private static function entry(\ZipArchive $zip, string $name): ?string {
		$entry = $zip->statName($name);
		$data = $entry !== false && $entry['size'] <= self::MAX_THUMBNAIL_SIZE ? $zip->getFromName($name) : false;
		return is_string($data) ? $data : null;
	}

	/** The thumbnail that a 3MF file names in its list of relationships */
	private static function namedThumbnail(\ZipArchive $zip): ?string {
		// read with a pattern: no XML parser for a file from anyone
		preg_match_all('/<Relationship\s[^>]*>/', self::entry($zip, '_rels/.rels') ?? '', $relationships);
		foreach ($relationships[0] as $relationship) {
			if (str_contains($relationship, '/metadata/thumbnail"') && preg_match('/\sTarget="\/?([^"]+)"/', $relationship, $target)) {
				return $target[1];
			}
		}
		return null;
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
			$this->logger->debug('3D thumbnail failed: ' . $e->getMessage(), ['app' => 'cadviewer3d']);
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
