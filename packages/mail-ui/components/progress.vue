<script setup lang="ts">
import { twMerge } from '@maizzle/framework';
import { computed, useAttrs } from 'vue';

/**
 * material-vue's Progress, still: a bar of `modelValue` out of `max`, on a
 * track at 20% of the primary colour. The fill is a table cell of that width,
 * which every client draws; material-vue's transform and pulse are not.
 *
 * The share is computed when the e-mail is built: a value that is not a
 * number — a placeholder, filled only at send time — **throws**, rather than
 * drawing an empty bar.
 */
defineOptions({ inheritAttrs: false });

const props = withDefaults(
	defineProps<{ modelValue?: number; max?: number; height?: number }>(),
	{ modelValue: 0, max: 100, height: 8 },
);

for (const [name, value] of [
	['modelValue', props.modelValue],
	['max', props.max],
	['height', props.height],
] as const) {
	if (
		typeof value !== 'number' ||
		!Number.isFinite(value) ||
		(name === 'height' && value <= 0)
	) {
		throw new Error(
			`NxProgress: ${name} must be a number known when the e-mail is built — a placeholder is filled only when it is sent`,
		);
	}
}

const attrs = useAttrs();
const percent = computed(() =>
	props.max > 0
		? Math.min(
				100,
				Math.max(0, Math.round((props.modelValue / props.max) * 100)),
			)
		: 0,
);
/** Outlook's shape for a thin cell, as `NxSeparator`'s: height, line and font alike. */
const cell = computed(
	() =>
		`height: ${props.height}px; line-height: ${props.height}px; font-size: ${props.height}px; mso-line-height-rule: exactly;`,
);
// `twMerge` drops a conflicting `bg-primary-N` in `attrs.class` for the base's
// `bg-primary-20` (same Tailwind colour group), but it does not know our
// `nx-dark-*` twin conflicts with it too — left as `nx-dark-bg-primary-20`
// unconditionally, an overridden track (as `NxRatioCard`'s `bg-primary-15`)
// would keep the wrong dark class. Read the tint back off the incoming
// override instead, so the two always match. Only `15` and `20` have a
// `.nx-dark-bg-primary-N` rule in `theme.css` — the track's own tint never
// goes darker than `20`, so the other primary tints (`40`/`50`, used only as
// borders elsewhere) are deliberately not matched here: they would produce a
// class with no CSS behind it, silently keeping the light colour.
const TRACK_TINT = /(?:^|\s)bg-primary-(15|20)(?:\s|$)/;
const classes = computed(() => {
	const override = attrs.class as string | undefined;
	const tint = TRACK_TINT.exec(override ?? '')?.[1] ?? '20';
	return twMerge(
		`mb-4 w-full rounded-full bg-primary-20 nx-dark-bg-primary-${tint}`,
		override,
	);
});
</script>

<template>
  <!-- Left out of the plain-text version, where a bar says nothing: Maizzle keeps what is inside in the HTML. -->
  <NotPlaintext>
  <table v-bind="{ ...attrs, class: undefined }" :class="classes" role="progressbar" :aria-valuenow="modelValue" aria-valuemin="0" :aria-valuemax="max" cellpadding="0" cellspacing="0">
    <tr>
      <td v-if="percent > 0" class="rounded-full bg-primary nx-dark-bg-primary" :height="height" :style="`width: ${percent}%; ${cell}`">&zwj;</td>
      <td v-if="percent < 100" :height="height" :style="cell">&zwj;</td>
    </tr>
  </table>
  </NotPlaintext>
</template>
