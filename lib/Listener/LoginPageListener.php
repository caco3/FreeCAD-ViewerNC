<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Listener;

use OCA\CADViewer3D\AppInfo\Application;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Util;

/**
 * Has the login page delete what the viewer kept in the browser.
 *
 * @template-implements IEventListener<BeforeLoginTemplateRenderedEvent>
 */
class LoginPageListener implements IEventListener {
	#[\Override]
	public function handle(Event $event): void {
		if ($event instanceof BeforeLoginTemplateRenderedEvent) {
			Util::addScript(Application::APP_ID, Application::APP_ID . '-logout');
		}
	}
}
