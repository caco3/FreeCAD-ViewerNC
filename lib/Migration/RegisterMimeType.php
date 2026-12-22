<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\FreeCADViewerNC\Migration;

use OCA\FreeCADViewerNC\AppInfo\Application;
use OCP\Files\IMimeTypeLoader;
use OCP\Migration\IOutput;
use OCP\Migration\IRepairStep;
use Psr\Log\LoggerInterface;

/**
 * Nextcloud does not know .FCStd: files get application/octet-stream and the Viewer cannot choose a handler.
 * This adds the extension to config/mimetypemapping.json (the documented admin mechanism) and gives the
 * files that already exist the new type.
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
		return 'Register the FreeCAD file type (.FCStd)';
	}

	#[\Override]
	public function run(IOutput $output): void {
		$file = \OC::$configDir . 'mimetypemapping.json';
		$mapping = [];
		if (is_file($file)) {
			$decoded = json_decode((string)file_get_contents($file), true);
			if (!is_array($decoded)) {
				$output->warning('config/mimetypemapping.json is not valid JSON: add "' . self::EXTENSION . '": ["' . Application::MIME_TYPE . '"] yourself.');
				return;
			}
			$mapping = $decoded;
		}
		if (($mapping[self::EXTENSION] ?? null) !== [Application::MIME_TYPE]) {
			$mapping[self::EXTENSION] = [Application::MIME_TYPE];
			$json = json_encode($mapping, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
			if ($json === false || @file_put_contents($file, $json . "\n") === false) {
				$message = 'Cannot write config/mimetypemapping.json: add "' . self::EXTENSION . '": ["' . Application::MIME_TYPE . '"] yourself, then run occ maintenance:mimetype:update-db --repair-filecache.';
				$this->logger->warning($message, ['app' => Application::APP_ID]);
				$output->warning($message);
				return;
			}
			$output->info('Added .FCStd to config/mimetypemapping.json');
		}
		// Files uploaded earlier are stored as application/octet-stream.
		$this->mimeTypeLoader->reset();
		$updated = $this->mimeTypeLoader->updateFilecache(self::EXTENSION, $this->mimeTypeLoader->getId(Application::MIME_TYPE));
		if ($updated > 0) {
			$output->info("Updated the type of $updated existing FreeCAD file(s)");
		}
	}
}
