<script setup lang="ts">
import { twMerge } from '@maizzle/framework';
import { computed, useAttrs } from 'vue';

/**
 * A code the reader types in, such as a one-time code: 32px, spaced (0.25em, with 8px more padding before it so it
 * stays centred) and in monospace, on material-vue's muted background.
 */
defineOptions({ inheritAttrs: false });

const attrs = useAttrs();
const classes = computed(() =>
	twMerge(
		// `bg-muted` follows a project-set `color-muted-dark`, same as
		// `color-primary-dark` (see theme.css); its text is `text-foreground` in
		// light mode, matching material-vue, but flips to
		// `color-muted-foreground-dark` instead of staying pinned to the unflipped
		// foreground once its own ground has flipped: docs/guide/dark-mode.md.
		'rounded-xl bg-muted nx-dark-bg-muted px-6 py-5 pl-8 text-center font-mono text-[32px] leading-[40px] font-bold tracking-[0.25em] text-foreground nx-dark-text-muted-foreground',
		attrs.class as string,
	),
);
</script>

<template>
  <table class="mb-4 w-full" role="presentation" cellpadding="0" cellspacing="0">
    <tr>
      <td v-bind="{ ...attrs, class: undefined }" :class="classes"><slot /></td>
    </tr>
  </table>
</template>
