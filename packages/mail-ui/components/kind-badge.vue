<script setup lang="ts">
import { getCurrentInstance } from 'vue';
import { KIND_LOOK, type MailKind } from './kind';
import { dirOf, hasPlaceholder } from './ui';

/**
 * What an e-mail is about, as a 44px round badge with a glyph above its
 * title: a warning for `security`, a tick for `success`, an arrow for
 * `action`. Its colours are tokens of their own (`color-kind-*`, with dark
 * twins), since `warning` fails AA at 15%. Classic Outlook draws it as a
 * tinted square. The glyph is decoration (`aria-hidden`): the title says it.
 */
const props = defineProps<{
	kind: MailKind;
	/** A glyph of your own, known when the e-mail is built. */
	glyph?: string;
}>();

if (props.glyph !== undefined && hasPlaceholder(props.glyph)) {
	throw new Error(
		'NxKindBadge: glyph must be known when the e-mail is built — a placeholder is filled only when it is sent',
	);
}

const look = KIND_LOOK[props.kind];
if (look === undefined) {
	throw new Error(
		`NxKindBadge: kind must be security, success or action, not ${String(props.kind)}`,
	);
}
const globals: Record<string, unknown> =
	getCurrentInstance()?.appContext.config.globalProperties ?? {};
const rtl = dirOf(globals) === 'rtl';
const glyph = props.glyph ?? (rtl ? (look.rtlGlyph ?? look.glyph) : look.glyph);
</script>

<template>
  <table class="mb-5" role="presentation" cellpadding="0" cellspacing="0">
    <tr>
      <td width="44" height="44" :class="`size-[44px] rounded-full text-center align-middle text-[22px] leading-[44px] ${look.class}`" aria-hidden="true">{{ glyph }}</td>
    </tr>
  </table>
</template>
