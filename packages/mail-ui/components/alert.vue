<script setup lang="ts">
import { twMerge } from '@maizzle/framework';
import { computed, getCurrentInstance, useAttrs, useSlots } from 'vue';
import { dirOf } from './ui';

/** material-vue's Alert: a tinted block with a thick bar on its left. */
type Variant =
	| 'primary'
	| 'secondary'
	| 'error'
	| 'success'
	| 'info'
	| 'warning'
	| 'security'
	| 'foreground';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
	defineProps<{
		variant?: Variant;
		title?: string;
		/**
		 * A short bold opening for a one-line `description` ("Not you?"), set in
		 * the same line rather than as a bold block of its own.
		 */
		lead?: string;
		description?: string;
	}>(),
	{ variant: 'primary' },
);

const VARIANT: Record<Variant, string> = {
	primary: 'border-primary bg-primary-5',
	secondary: 'border-secondary bg-secondary-5',
	error: 'border-error bg-error-5',
	success: 'border-success bg-success-5',
	info: 'border-info bg-info-5',
	warning: 'border-warning bg-warning-5',
	// The amber of the security kind badge, never the salmon of `warning`. The
	// bar's colour is set per side: an all-sides colour that is a plain hex
	// value is inlined as the `border` shorthand, which wipes the bar's width.
	security:
		'border-l-kind-security-foreground border-r-kind-security-foreground nx-dark-border-l-kind-security nx-dark-border-r-kind-security bg-kind-security nx-dark-bg-kind-security',
	foreground: 'border-foreground bg-muted nx-dark-bg-muted',
};

/** material-vue colours the icon with the variant: `[&_svg]:text-<variant>`. */
const ICON: Record<Variant, string> = {
	primary: 'text-primary',
	secondary: 'text-secondary',
	error: 'text-error',
	success: 'text-success',
	info: 'text-info',
	warning: 'text-warning',
	security: 'text-kind-security-foreground nx-dark-text-kind-security',
	// Every other variant's ground is a light tint with no dark twin at all
	// (see theme.css): its text stays un-flipped too, since there is nothing
	// for it to follow. `foreground`'s ground is `bg-muted` instead, which
	// does have one (`color-muted-dark`) — a text colour flips only if its own
	// ground does, so this is the one variant whose icon, title and
	// description (below) flip with it, to `color-muted-foreground-dark`,
	// rather than staying pinned to the unflipped `color-foreground`:
	// docs/guide/dark-mode.md.
	foreground: 'text-foreground nx-dark-text-muted-foreground',
};

/** Only `foreground`'s ground flips (`bg-muted`, above): its title and
 * description are the one case where muted text may follow it too. */
const BODY_DARK: Partial<Record<Variant, string>> = {
	security: 'nx-dark-text-kind-security',
	foreground: 'nx-dark-text-muted-foreground',
};

/**
 * The title is a heading's size and weight, except in the `security` variant:
 * there it is the e-mail's fact in a sentence, so it reads at body size and
 * regular weight and never outranks the e-mail's own title.
 */
const TITLE: Partial<Record<Variant, string>> = {
	security: 'text-sm font-normal leading-5',
};

const descriptionClass = computed(
	() =>
		`m-0 text-sm ${props.variant === 'security' ? 'text-kind-security-foreground' : 'text-muted-foreground'} ${props.variant === 'foreground' ? 'nx-dark-text-muted-foreground' : (BODY_DARK[props.variant] ?? '')}`,
);

const globals: Record<string, unknown> =
	getCurrentInstance()?.appContext.config.globalProperties ?? {};
const dir = computed(() => dirOf(globals));
const attrs = useAttrs();
const slots = useSlots();
const classes = computed(() =>
	twMerge(
		`border-0 border-solid p-4 ${dir.value === 'rtl' ? 'border-r-8' : 'border-l-8'}`,
		VARIANT[props.variant],
		attrs.class as string,
	),
);
</script>

<template>
  <table class="mb-4 w-full" role="presentation" cellpadding="0" cellspacing="0" :dir="dir">
    <tr>
      <td v-bind="{ ...attrs, class: undefined }" :class="classes">
        <table class="w-full" role="presentation" cellpadding="0" cellspacing="0" :dir="dir">
          <tr>
            <td v-if="slots.icon" :class="`w-6 align-top ${dir === 'rtl' ? 'pl-2' : 'pr-2'} ${ICON[props.variant]}`"><slot name="icon" /></td>
            <td class="align-top">
              <p v-if="title || slots.title" :class="`m-0 mb-1 ${TITLE[variant] ?? 'text-base font-bold'} text-foreground ${BODY_DARK[variant] ?? ''}`"><slot name="title">{{ title }}</slot></p>
              <p v-if="lead" :class="descriptionClass"><strong class="font-bold">{{ lead }}</strong>{{ ' ' }}<slot name="description">{{ description }}</slot></p>
              <p v-else-if="description || slots.description" :class="descriptionClass"><slot name="description">{{ description }}</slot></p>
              <slot />
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</template>
