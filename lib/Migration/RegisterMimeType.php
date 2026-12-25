<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Migration;

use OCA\CADViewer3D\AppInfo\Application;
use OCP\Files\IMimeTypeLoader;
use OCP\Migration\IOutput;
use OCP\Migration\IRepairStep;
use Psr\Log\LoggerInterface;

/**
 * Nextcloud does not know .FCStd, .step, .stl and .3mf: files get application/octet-stream and the Viewer cannot choose a
 * handler. This adds the extensions to config/mimetypemapping.json (the documented admin mechanism) and gives the
 * files that already exist the new types. A type that an admin or another app chose for STEP, STL or 3MF stays.
 */
class RegisterMimeType implements IRepairStep {
	public const EXTENSION = 'fcstd';

	public function __construct(
		private IMimeTypeLoader $mimeTypeLoader,
		private LoggerInterface $logger,
	) {
	}

	#[\Override]
	public function getName(): string {
		return 'Register the file types of the 3D viewer (.FCStd, .step, .stp, .stl, .3mf)';
	}

	#[\Override]
	public function run(IOutput $output): void {
		$file = \OC::$configDir . 'mimetypemapping.json';
		$own = [self::EXTENSION => Application::MIME_TYPE] + Application::OTHER_TYPES;
		$mapping = [];
		if (is_file($file)) {
			$decoded = json_decode((string)file_get_contents($file), true);
			if (!is_array($decoded)) {
				$output->warning('config/mimetypemapping.json is not valid JSON: add ' . $this->entries($own) . ' yourself.');
				return;
			}
			$mapping = $decoded;
		}
		$added = [];
		foreach ($own as $extension => $type) {
			$current = $mapping[$extension] ?? null;
			if ($current !== [$type] && ($current === null || $extension === self::EXTENSION)) {
				$mapping[$extension] = [$type];
				$added[$extension] = $type;
			}
		}
		if ($added !== []) {
			$json = json_encode($mapping, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
			if ($json === false || @file_put_contents($file, $json . "\n") === false) {
				$message = 'Cannot write config/mimetypemapping.json: add ' . $this->entries($added) . ' yourself, then run occ maintenance:mimetype:update-db --repair-filecache.';
				$this->logger->warning($message, ['app' => Application::APP_ID]);
				$output->warning($message);
				return;
			}
			$output->info('Added .' . implode(', .', array_keys($added)) . ' to config/mimetypemapping.json');
		}
		// Files uploaded earlier are stored as application/octet-stream.
		$this->mimeTypeLoader->reset();
		$updated = 0;
		foreach ($own as $extension => $type) {
			if (($mapping[$extension] ?? null) === [$type]) {
				$updated += $this->mimeTypeLoader->updateFilecache($extension, $this->mimeTypeLoader->getId($type));
			}
		}
		if ($updated > 0) {
			$output->info("Updated the type of $updated existing file(s)");
		}
	}

	/** @param array<string, string> $types */
	private function entries(array $types): string {
		$entries = [];
		foreach ($types as $extension => $type) {
			$entries[] = '"' . $extension . '": ["' . $type . '"]';
		}
		return implode(', ', $entries);
	}
}
