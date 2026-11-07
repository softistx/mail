<script setup lang="ts">
import { twMerge } from '@maizzle/framework';
import { computed, useAttrs } from 'vue';

/**
 * A link in text, as material's prose link: `text-info`, no underline at
 * rest, and on hover an underline (4px offset) over a tint of the colour.
 * Pass `underline` where colour alone must not tell a link from its text, as
 * on a phone, which has no hover. Its ground (the card or the page
 * background) always flips in dark mode, so its text flips with
 * `color-info-dark` too: see docs/guide/dark-mode.md.
 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{ href: string; underline?: boolean }>(), {
	underline: false,
});

const attrs = useAttrs();
const classes = computed(() =>
	twMerge(
		'text-info nx-dark-text-info [text-underline-offset:4px]',
		props.underline
			? 'underline'
			: 'no-underline hover:underline hover:bg-info-10 nx-dark-hover-bg-info-10',
		attrs.class as string,
	),
);
</script>

<template>
  <!-- biome-ignore lint/a11y/useAnchorContent: the link's text is the slot, which Biome cannot see. -->
  <a v-bind="{ ...attrs, class: undefined }" :href="href" :class="classes"><slot /></a>
</template>
