<script setup lang="ts">
import { twMerge } from '@maizzle/framework';
import { computed, inject, resolveComponent, useAttrs } from 'vue';
import {
	BUTTON_GROUP,
	type Color,
	type ColourVariant,
	hasPlaceholder,
} from './ui';

// Not a literal <Plaintext> tag: the compatibility scan of `maizzle serve` reads that as the HTML element that swallows the rest of the template.
const TextOnly = resolveComponent('Plaintext');

/**
 * material-vue's IconButton, as a link: a round `NxButton` holding one icon,
 * 36 pixels across. An e-mail has no icon font: `icon` is an image by absolute
 * URL (`https://…`), drawn at 16 pixels, or a character such as `★`; the
 * default slot takes any other content. Whether `icon` is an image is decided
 * when the e-mail is built: a placeholder there **throws**; an image known
 * only when it is sent is an `<img>` in the default slot. Its name for a reader is its
 * `aria-label`, else its `tooltip`, which is also its `title`; the plain-text
 * version writes that name before the link, or the character without one.
 */
defineOptions({ inheritAttrs: false });

const props = defineProps<{
	href: string;
	icon?: string;
	variant?: ColourVariant;
	color?: Color;
	tooltip?: string;
}>();

if (props.icon !== undefined && hasPlaceholder(props.icon)) {
	throw new Error(
		'NxIconButton: icon must be known when the e-mail is built — a placeholder is filled only when it is sent',
	);
}

const attrs = useAttrs();
const label = computed(
	() => (attrs['aria-label'] as string | undefined) ?? props.tooltip,
);
const inGroup = inject(BUTTON_GROUP, false);
// Round, unless a group makes it `rounded` like the buttons beside it.
const classes = computed(() =>
	twMerge(
		inGroup ? '' : 'rounded-full',
		// An outlined one takes 1px off for its line: 36 across, as the others.
		props.variant === 'outlined' ? 'p-[9px] leading-4' : 'p-2.5 leading-4',
		attrs.class as string,
	),
);
const isImage = computed(
	() => props.icon !== undefined && /^https?:\/\//.test(props.icon),
);
</script>

<template>
  <NxButton
    v-bind="{ ...attrs, class: undefined }"
    :href="href"
    :variant="variant"
    :color="color"
    size="sm"
    :title="tooltip"
    :aria-label="label"
    :class="classes"
  ><NotPlaintext><span class="inline-block w-4 text-center align-top"><slot><img v-if="isImage" :src="icon" width="16" height="16" :alt="label ?? ''" class="block"><template v-else>{{ icon }}</template></slot></span></NotPlaintext><component :is="TextOnly">{{ label ?? (isImage ? '' : icon) }}</component></NxButton>
</template>
