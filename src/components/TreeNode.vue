<!--
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
<script setup>
import { ref } from 'vue'

const props = defineProps({
	node: { type: Object, required: true },
	state: { type: Function, required: true },
	selected: { type: String, default: null },
	depth: { type: Number, default: 0 },
})
const emit = defineEmits(['toggle', 'select'])
const open = ref(true)

function colour(obj) {
	if (!obj.hasShape) return 'transparent'
	return obj.color ? `rgb(${obj.color.r},${obj.color.g},${obj.color.b})` : '#c8ccd2'
}
</script>

<template>
	<li>
		<div class="row" :class="{ selected: selected === node.obj.name }" :style="{ paddingInlineStart: depth * 14 + 4 + 'px' }">
			<button v-if="node.children.length" class="fold" :class="{ open }" :aria-label="open ? 'Collapse' : 'Expand'" @click="open = !open" />
			<span v-else class="fold" />
			<input type="checkbox"
				:checked="props.state(node.obj.name) === true"
				:indeterminate.prop="props.state(node.obj.name) === 'mixed'"
				@change="emit('toggle', node.obj.name, $event.target.checked)">
			<span class="swatch" :style="{ background: colour(node.obj) }" />
			<span class="label" :title="`${node.obj.label} (${node.obj.type})`" @click="emit('select', node.obj.name)">{{ node.obj.label }}</span>
		</div>
		<ul v-if="node.children.length && open">
			<TreeNode v-for="child in node.children"
				:key="child.obj.name"
				:node="child"
				:state="state"
				:selected="selected"
				:depth="depth + 1"
				@toggle="(n, v) => emit('toggle', n, v)"
				@select="(n) => emit('select', n)" />
		</ul>
	</li>
</template>

<style scoped>
ul { list-style: none; margin: 0; padding: 0; }
.row { display: flex; align-items: center; gap: 4px; min-height: 28px; border-radius: var(--border-radius-small, 4px); }
.row.selected { background: var(--color-primary-element-light, #dbe8ff); }
.row input { margin: 0; flex: none; }
.swatch { width: 10px; height: 10px; border-radius: 2px; flex: none; box-shadow: inset 0 0 0 1px var(--color-border-dark, #8888); }
.label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; flex: 1; }
.fold { width: 16px; height: 16px; flex: none; padding: 0; border: 0; background: none; cursor: pointer; position: relative; }
.fold.open::before, .fold:not(.open)::before { content: ''; position: absolute; inset: 4px 5px; border-right: 2px solid var(--color-text-maxcontrast); border-bottom: 2px solid var(--color-text-maxcontrast); transform: rotate(-45deg); }
.fold.open::before { transform: rotate(45deg) translate(-1px, -1px); }
span.fold { cursor: default; }
</style>
