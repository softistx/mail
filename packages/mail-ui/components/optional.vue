<script setup lang="ts">
import { createStaticVNode } from 'vue';
import { hasPlaceholder, wholePlaceholderName } from '../src/placeholder';

/**
 * A section that exists only when a value does. A literal value is decided
 * when the e-mail is built: its slot is written when the value is non-empty
 * (`negate` inverts it). A placeholder (`{{ logoUrl }}`) is known only when
 * the e-mail is sent, so the slot is wrapped in comment markers a consumer
 * resolves then — `<!--nx:if logoUrl-->…<!--nx:end logoUrl-->`, or `nx:unless`
 * with `negate`. The markers hold no braces, so the manifest counts no
 * variable for them, and the build keeps them (`ui()` tells the purge step
 * to leave comments that start `nx:`).
 */
const props = withDefaults(
	defineProps<{
		/** A literal, or one whole `{{ placeholder }}`. */
		value?: string;
		/** Write the slot when the value is absent instead of present. */
		negate?: boolean;
	}>(),
	{ value: '', negate: false },
);

// One whole `{{ name }}` placeholder, as `@softistx/mail`'s renderer reads one.
const name = wholePlaceholderName(props.value);
if (name === null && hasPlaceholder(props.value)) {
	throw new Error(
		'NxOptional: value must be one whole {{ placeholder }} or a literal, not text around a placeholder',
	);
}
const plain = name === null;
const show = props.value.trim() !== '' !== props.negate;
const open = () =>
	createStaticVNode(`<!--${props.negate ? 'nx:unless' : 'nx:if'} ${name}-->`, 1);
const close = () => createStaticVNode(`<!--nx:end ${name}-->`, 1);
</script>

<template>
  <template v-if="plain"><slot v-if="show" /></template>
  <template v-else><component :is="open" /><slot /><component :is="close" /></template>
</template>
