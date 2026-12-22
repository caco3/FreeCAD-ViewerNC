<?php

declare(strict_types=1);

// SPDX-License-Identifier: AGPL-3.0-or-later

namespace OCA\FCStdViewer\Listener;

use OCP\AppFramework\Http\ContentSecurityPolicy;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Security\CSP\AddContentSecurityPolicyEvent;

/**
 * The 3D kernel (OpenCASCADE) is a WebAssembly module: the browser needs 'wasm-unsafe-eval' to compile it.
 * That allows WebAssembly only, not eval() of JavaScript.
 *
 * @template-implements IEventListener<AddContentSecurityPolicyEvent>
 */
class CspListener implements IEventListener {
	#[\Override]
	public function handle(Event $event): void {
		if (!$event instanceof AddContentSecurityPolicyEvent) {
			return;
		}
		$policy = new ContentSecurityPolicy();
		$policy->allowEvalWasm();
		$event->addPolicy($policy);
	}
}
