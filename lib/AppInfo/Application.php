<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\FCStdViewer\AppInfo;

use OCA\FCStdViewer\Listener\CspListener;
use OCA\FCStdViewer\Listener\LoadViewerListener;
use OCA\FCStdViewer\Preview\FcstdPreview;
use OCA\Viewer\Event\LoadViewer;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\Security\CSP\AddContentSecurityPolicyEvent;

class Application extends App implements IBootstrap {
	public const APP_ID = 'fcstdviewer';
	public const MIME_TYPE = 'application/x-extension-fcstd';

	public function __construct() {
		parent::__construct(self::APP_ID);
	}

	#[\Override]
	public function register(IRegistrationContext $context): void {
		// The Viewer app (shipped with Nextcloud) fires LoadViewer whenever it may open a file.
		$context->registerEventListener(LoadViewer::class, LoadViewerListener::class);
		// The 3D kernel is WebAssembly.
		$context->registerEventListener(AddContentSecurityPolicyEvent::class, CspListener::class);
		$context->registerPreviewProvider(FcstdPreview::class, '/^application\/x-extension-fcstd$/');
	}

	#[\Override]
	public function boot(IBootContext $context): void {
	}
}
