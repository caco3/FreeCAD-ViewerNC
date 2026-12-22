<!--
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup>
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { translate as t } from '@nextcloud/l10n'
import { FcstdScene } from 'fcstd-js'
import wasmUrl from 'occt-import-js/dist/occt-import-js.wasm?url'
import TreeNode from './components/TreeNode.vue'

const props = defineProps({
	// The props the Viewer app gives to its handlers; only these are used.
	filename: { type: String, default: '' },
	basename: { type: String, default: '' },
	source: { type: String, default: undefined },
	active: { type: Boolean, default: false },
})

// The Viewer shows its spinner until a handler reports that it is loaded; this view has its own progress note.
const emit = defineEmits(['update:loaded', 'update:canSwipe', 'update:editing', 'error'])
defineOptions({ inheritAttrs: false })

const canvas = ref(null)
const scene = shallowRef(null)
const tree = ref([])
const busy = ref('')
const error = ref('')
const showTree = ref(window.innerWidth > 700)
const edges = ref(true)
const wireframe = ref(false)
const selected = ref(null)
const tick = ref(0) // changes when visibility changes, so that the tree redraws
const views = ['iso', 'front', 'back', 'top', 'bottom', 'left', 'right']
const viewNames = {
	iso: t('fcstdviewer', 'Isometric'),
	front: t('fcstdviewer', 'Front'),
	back: t('fcstdviewer', 'Back'),
	top: t('fcstdviewer', 'Top'),
	bottom: t('fcstdviewer', 'Bottom'),
	left: t('fcstdviewer', 'Left'),
	right: t('fcstdviewer', 'Right'),
}

function background() {
	return getComputedStyle(document.body).getPropertyValue('--color-main-background').trim() || '#ffffff'
}

const state = (name) => (tick.value, scene.value?.state(name))

async function toggle(name, visible) {
	await scene.value.setVisible(name, visible)
	busy.value = ''
}

onMounted(async () => {
	emit('update:loaded', true)
	// Dragging orbits the model; it must not swipe to the next file.
	emit('update:canSwipe', false)
	const s = new FcstdScene(canvas.value, { wasmUrl, background: background() })
	scene.value = s
	s.addEventListener('tree', (e) => { tree.value = e.detail })
	s.addEventListener('progress', (e) => {
		const { done, total, label } = e.detail
		busy.value = label ? t('fcstdviewer', 'Preparing {label} ({done}/{total})', { label, done: done + 1, total }) : ''
	})
	s.addEventListener('visibility', () => { tick.value++ })
	s.addEventListener('select', (e) => { selected.value = e.detail })
	try {
		const response = await fetch(props.source, { credentials: 'same-origin' })
		if (!response.ok) throw new Error('HTTP ' + response.status)
		await s.load(await response.arrayBuffer())
		tick.value++
	} catch (e) {
		console.error('fcstdviewer', e)
		error.value = t('fcstdviewer', 'This file cannot be shown: {message}', { message: e.message })
	}
})

onBeforeUnmount(() => scene.value?.dispose())
</script>

<template>
	<div class="fcstd">
		<canvas ref="canvas" />
		<div class="toolbar">
			<select class="views" :aria-label="t('fcstdviewer', 'View')" @change="scene.fit($event.target.value); $event.target.value = ''">
				<option value="" selected disabled>
					{{ t('fcstdviewer', 'View') }}
				</option>
				<option v-for="v in views" :key="v" :value="v">
					{{ viewNames[v] }}
				</option>
			</select>
			<button @click="scene.fit()">
				{{ t('fcstdviewer', 'Fit') }}
			</button>
			<label><input v-model="edges" type="checkbox" @change="scene.setEdges(edges)"> {{ t('fcstdviewer', 'Edges') }}</label>
			<label><input v-model="wireframe" type="checkbox" @change="scene.setWireframe(wireframe)"> {{ t('fcstdviewer', 'Wireframe') }}</label>
			<button :class="{ active: showTree }" @click="showTree = !showTree">
				{{ t('fcstdviewer', 'Objects') }}
			</button>
		</div>
		<aside v-if="showTree && tree.length" class="tree">
			<ul>
				<TreeNode v-for="node in tree"
					:key="node.obj.name"
					:node="node"
					:state="state"
					:selected="selected"
					@toggle="toggle"
					@select="(n) => scene.select(n)" />
			</ul>
		</aside>
		<div v-if="busy" class="note">
			{{ busy }}
		</div>
		<div v-if="error" class="note error" role="alert">
			{{ error }}
		</div>
	</div>
</template>

<style scoped>
.fcstd { position: relative; width: 100%; height: 100%; background: var(--color-main-background); color: var(--color-main-text); overflow: hidden; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; outline: none; }
.toolbar { position: absolute; top: 8px; left: 8px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 6px 8px; border-radius: var(--border-radius-large, 12px); background: color-mix(in srgb, var(--color-main-background) 85%, transparent); box-shadow: 0 0 6px var(--color-box-shadow, #0004); backdrop-filter: blur(6px); }
.toolbar label { display: inline-flex; gap: 4px; align-items: center; cursor: pointer; }
.toolbar button, .toolbar select { min-height: 34px; width: auto; margin: 0; padding: 0 12px; border-radius: var(--border-radius-element, 8px); }
.toolbar button.active { background: var(--color-primary-element); color: var(--color-primary-element-text); border-color: var(--color-primary-element); }
.tree { position: absolute; top: 56px; right: 8px; bottom: 8px; width: min(320px, 70%); overflow: auto; padding: 6px; border-radius: var(--border-radius-large, 12px); background: color-mix(in srgb, var(--color-main-background) 88%, transparent); box-shadow: 0 0 6px var(--color-box-shadow, #0004); backdrop-filter: blur(6px); }
.tree ul { list-style: none; margin: 0; padding: 0; }
.note { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); padding: 6px 14px; border-radius: var(--border-radius-element, 8px); background: var(--color-main-background); box-shadow: 0 0 6px var(--color-box-shadow, #0004); max-width: 90%; }
.note.error { color: var(--color-error-text, #c00); }
</style>
