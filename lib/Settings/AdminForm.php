<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Settings;

use OCA\CADViewer3D\AppInfo\Application;
use OCA\CADViewer3D\Service\AppSettings;
use OCP\IL10N;
use OCP\Settings\DeclarativeSettingsTypes;
use OCP\Settings\IDeclarativeSettingsForm;

/** The administration page: Nextcloud draws the form and stores the values */
class AdminForm implements IDeclarativeSettingsForm {
	public function __construct(
		private IL10N $l10n,
	) {
	}

	#[\Override]
	public function getSchema(): array {
		$box = fn (string $name, string $title, string $label, string $description = ''): array => [
			'id' => AppSettings::KEYS[$name],
			'title' => $title,
			'label' => $label,
			'description' => $description,
			'type' => DeclarativeSettingsTypes::CHECKBOX,
			'default' => true,
		];
		return [
			'id' => 'cadviewer3d-admin',
			'priority' => 10,
			'section_type' => DeclarativeSettingsTypes::SECTION_TYPE_ADMIN,
			'section_id' => Application::APP_ID,
			'storage_type' => DeclarativeSettingsTypes::STORAGE_TYPE_INTERNAL,
			'title' => $this->l10n->t('CAD Viewer 3D'),
			'description' => $this->l10n->t('Which files open in CAD Viewer 3D. Changes apply when a page is loaded again.'),
			'fields' => [
				$box('fcstd', $this->l10n->t('File types'), $this->l10n->t('FreeCAD files (.FCStd)')),
				$box('step', '', $this->l10n->t('STEP files (.step, .stp)')),
				$box('stl', '', $this->l10n->t('STL files (.stl)')),
				$box('3mf', '', $this->l10n->t('3MF files (.3mf)')),
				$box(
					'cache',
					$this->l10n->t('Faster reload'),
					$this->l10n->t('Keep cached models in the browser'),
					$this->l10n->t('A file opens much faster the next time, and an unchanged one is not downloaded again. The files and their geometry stay in each user\'s browser until the login page is shown again, for example after logging out. Needs HTTPS. When switched off, they are deleted the next time the user opens Nextcloud.'),
				),
			],
		];
	}
}
