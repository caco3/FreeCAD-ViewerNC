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
 * Uninstall cleanup: takes back what RegisterMimeType did. The entry in config/mimetypemapping.json is removed
 * only if it is still the app's own; an entry an admin changed to another type stays, and so do the files then.
 */
class UnregisterMimeType implements IRepairStep {
	public function __construct(
		private IMimeTypeLoader $mimeTypeLoader,
		private LoggerInterface $logger,
	) {
	}

	#[\Override]
	public function getName(): string {
		return 'Remove the file types of the 3D viewer';
	}

	#[\Override]
	public function run(IOutput $output): void {
		$file = \OC::$configDir . 'mimetypemapping.json';
		if (!is_file($file)) {
			return;
		}
		$mapping = json_decode((string)file_get_contents($file), true);
		if (!is_array($mapping)) {
			return;
		}
		$removed = [];
		foreach ([RegisterMimeType::EXTENSION => Application::MIME_TYPE] + Application::OTHER_TYPES as $extension => $type) {
			if (($mapping[$extension] ?? null) === [$type]) {
				unset($mapping[$extension]);
				$removed[] = $extension;
			}
		}
		if ($removed === []) {
			return;
		}
		// (object): an empty mapping must stay a JSON object
		$json = json_encode((object)$mapping, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
		$list = '.' . implode(', .', $removed);
		if ($json === false || @file_put_contents($file, $json . "\n") === false) {
			$message = 'Cannot write config/mimetypemapping.json: remove the entries for ' . $list . ' yourself.';
			$this->logger->warning($message, ['app' => Application::APP_ID]);
			$output->warning($message);
			return;
		}
		$this->mimeTypeLoader->reset();
		foreach ($removed as $extension) {
			$this->mimeTypeLoader->updateFilecache($extension, $this->mimeTypeLoader->getId('application/octet-stream'));
		}
		$output->info('Removed ' . $list . ' from config/mimetypemapping.json');
	}
}
