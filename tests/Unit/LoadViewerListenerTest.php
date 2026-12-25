<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\CADViewer3D\Tests\Unit;

use OCA\CADViewer3D\Listener\LoadViewerListener;
use OCP\EventDispatcher\Event;
use OCP\Security\IContentSecurityPolicyManager;
use PHPUnit\Framework\TestCase;

class LoadViewerListenerTest extends TestCase {
	public function testOtherEventsChangeNothing(): void {
		$manager = $this->createMock(IContentSecurityPolicyManager::class);
		$manager->expects($this->never())->method('addDefaultPolicy');
		(new LoadViewerListener($manager))->handle(new Event());
	}
}
