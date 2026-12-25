<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\AppInfo;

use OCA\CADViewer3D\Listener\LoadViewerListener;
use OCA\CADViewer3D\Listener\LoginPageListener;
use OCA\CADViewer3D\Preview\FcstdPreview;
use OCA\CADViewer3D\Settings\AdminForm;
use OCA\Viewer\Event\LoadViewer;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;

class Application extends App implements IBootstrap {
	public const APP_ID = 'cadviewer3d';
	public const MIME_TYPE = 'application/x-extension-fcstd';
	/** Further file types the viewer opens: extension => type */
	public const OTHER_TYPES = ['step' => 'model/step', 'stp' => 'model/step', 'stl' => 'model/stl', '3mf' => 'model/3mf'];

	public function __construct() {
		parent::__construct(self::APP_ID);
	}

	#[\Override]
	public function register(IRegistrationContext $context): void {
		// The Viewer app (shipped with Nextcloud) fires LoadViewer whenever it may open a file.
		$context->registerEventListener(LoadViewer::class, LoadViewerListener::class);
		$context->registerEventListener(BeforeLoginTemplateRenderedEvent::class, LoginPageListener::class);
		$context->registerDeclarativeSettings(AdminForm::class);
		$context->registerPreviewProvider(FcstdPreview::class, '/^(application\/x-extension-fcstd|model\/3mf)$/');
	}

	#[\Override]
	public function boot(IBootContext $context): void {
	}
}
