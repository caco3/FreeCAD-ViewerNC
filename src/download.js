// SPDX-License-Identifier: AGPL-3.0-or-later
// Reads a response while reporting how much of it has arrived.

/**
 * @param {Response} response
 * @param {(received: number, total: number) => void} onProgress total is 0 when the server does not tell it
 * @return {Promise<ArrayBuffer>}
 */
export async function readWithProgress(response, onProgress) {
	if (!response.body) return response.arrayBuffer()
	// with compression, Content-Length counts the compressed bytes and says nothing about what arrives here
	const length = response.headers.get('content-encoding') ? 0 : Number(response.headers.get('content-length')) || 0
	const reader = response.body.getReader()
	const chunks = []
	let received = 0
	for (let part = await reader.read(); !part.done; part = await reader.read()) {
		chunks.push(part.value)
		received += part.value.length
		onProgress(received, received <= length ? length : 0)
	}
	const data = new Uint8Array(received)
	let at = 0
	for (const chunk of chunks) {
		data.set(chunk, at)
		at += chunk.length
	}
	return data.buffer
}
