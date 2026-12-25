<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Listener;

use OCA\CADViewer3D\AppInfo\Application;
use OCA\CADViewer3D\Service\AppSettings;
use OCA\Viewer\Event\LoadViewer;
use OCP\AppFramework\Http\EmptyContentSecurityPolicy;
use OCP\AppFramework\Services\IInitialState;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Security\IContentSecurityPolicyManager;
use OCP\Util;

/**
 * @template-implements IEventListener<LoadViewer>
 */
class LoadViewerListener implements IEventListener {
	public function __construct(
		private IContentSecurityPolicyManager $cspManager,
		private IInitialState $initialState,
		private AppSettings $settings,
	) {
	}

	#[\Override]
	public function handle(Event $event): void {
		if (!$event instanceof LoadViewer) {
			return;
		}
		Util::addScript(Application::APP_ID, Application::APP_ID . '-main', 'viewer');
		$this->initialState->provideInitialState('settings', $this->settings->all());
		// The 3D kernel runs in a web worker. Public share pages have no worker-src, so the browser falls back to
		// script-src, which only knows the page's nonce, and blocks it. Allow workers from this server, nothing else.
		$policy = new EmptyContentSecurityPolicy();
		$policy->addAllowedWorkerSrcDomain("'self'");
		$this->cspManager->addDefaultPolicy($policy);
	}
}
