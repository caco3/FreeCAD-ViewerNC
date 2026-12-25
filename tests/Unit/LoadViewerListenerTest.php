<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Tests\Unit;

use OCA\CADViewer3D\Listener\LoadViewerListener;
use OCA\CADViewer3D\Service\AppSettings;
use OCP\AppFramework\Services\IInitialState;
use OCP\EventDispatcher\Event;
use OCP\IAppConfig;
use OCP\Security\IContentSecurityPolicyManager;
use PHPUnit\Framework\TestCase;

class LoadViewerListenerTest extends TestCase {
	public function testOtherEventsChangeNothing(): void {
		$manager = $this->createMock(IContentSecurityPolicyManager::class);
		$manager->expects($this->never())->method('addDefaultPolicy');
		$state = $this->createMock(IInitialState::class);
		$state->expects($this->never())->method('provideInitialState');
		(new LoadViewerListener($manager, $state, new AppSettings($this->createMock(IAppConfig::class))))->handle(new Event());
	}
}
