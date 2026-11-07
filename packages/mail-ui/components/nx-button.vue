<script setup lang="ts">
import { twMerge } from '@maizzle/framework';
import { computed, inject, useAttrs } from 'vue';
import {
	BUTTON_GROUP,
	type Color,
	type ColourVariant,
	colourVariant,
} from './ui';

/**
 * material's Button as a link: its variants, colours and sizes, on
 * Maizzle's `<Button>`, which pads it for Outlook. Named `nx-button.vue`,
 * not `button.vue`: there, Vue would read `<Button>` as this file itself.
 *
 * In an `NxButtonGroup`, as material-vue's group restyles its buttons, it is
 * `rounded` rather than a pill, and `tonal` unless it says its variant — or
 * `filled`, for the one marked `data-state="active"`.
 */
type Size = 'xs' | 'sm' | 'default' | 'lg';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
	defineProps<{
		href: string;
		variant?: ColourVariant;
		color?: Color;
		size?: Size;
		align?: 'left' | 'center' | 'right';
	}>(),
	{ color: 'primary', size: 'default' },
);

/** The chip's colours, plus what a link must reset. */
const EXTRA: Record<ColourVariant, string> = {
	filled: '',
	tonal: '',
	outlined: 'bg-transparent',
	ghost: 'bg-transparent',
	link: 'bg-transparent no-underline hover:underline underline-offset-4',
};

/**
 * material's Button sizes (button.variants.ts): the height is the padding
 * plus an explicit line height, since a client ignores `height` on an `<a>`;
 * the radius is half the height. `msoPt` is the vertical padding, `msoPb`
 * twice that less 1px, and `msoPx` the horizontal padding as a percentage of
 * the font size: what Maizzle's Button derives the same padding from in
 * classic Outlook, which draws a square corner.
 */
const SIZE: Record<
	Size,
	{ class: string; msoPt: string; msoPb: string; msoPx: number }
> = {
	xs: {
		class:
			'rounded-[12px] px-3 py-1 text-[12px] leading-[16px] tracking-[0.0417em] font-[560]',
		msoPt: '4px',
		msoPb: '7px',
		msoPx: 100,
	},
	sm: {
		class:
			'rounded-[16px] px-4 py-1.5 text-[14px] leading-[20px] tracking-[0.0071em] font-[580]',
		msoPt: '6px',
		msoPb: '11px',
		msoPx: 114,
	},
	default: {
		class:
			'rounded-[18px] px-[18px] py-2 text-[14px] leading-[20px] tracking-[0.0071em] font-[600]',
		msoPt: '8px',
		msoPb: '15px',
		msoPx: 129,
	},
	lg: {
		class:
			'rounded-[20px] px-6 py-2 text-[16px] leading-[24px] tracking-[0.0094em] font-[620]',
		msoPt: '8px',
		msoPb: '15px',
		msoPx: 150,
	},
};

const attrs = useAttrs();
const inGroup = inject(BUTTON_GROUP, false);
const resolved = computed<ColourVariant>(
	() =>
		props.variant ??
		(inGroup
			? attrs['data-state'] === 'active'
				? 'filled'
				: 'tonal'
			: 'filled'),
);
const size = computed(() => SIZE[props.size]);
const classes = computed(() =>
	twMerge(
		`inline-block font-sans ${size.value.class}`,
		inGroup && resolved.value !== 'link' ? 'rounded' : '',
		colourVariant(resolved.value, props.color),
		EXTRA[resolved.value],
		attrs.class as string,
	),
);
</script>

<template>
  <Button
    v-bind="{ ...attrs, class: undefined }"
    :href="href"
    :variant="resolved === 'link' ? 'link' : 'solid'"
    :align="align ?? null"
    :mso-pt="size.msoPt"
    :mso-pb="size.msoPb"
    :mso-px="size.msoPx"
    :class="classes"
  ><slot /></Button>
</template>
