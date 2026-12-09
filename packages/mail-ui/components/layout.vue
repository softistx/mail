<script setup lang="ts">
import { getCurrentInstance, resolveComponent } from 'vue';
import type { MailKind } from './kind';
import { dirOf, localeOf, sharedMessage, useUi } from './ui';

/**
 * The page of an e-mail: the brand's header, the content on a card, and a
 * footer. The theme's tokens are in its `<style>`, so every component inside
 * uses them.
 */
const props = withDefaults(
	defineProps<{
		/** Default the template's locale from `@softistx/mail-i18n`, else `en`. */
		lang?: string;
		/** The text a client shows beside the subject, before the e-mail is opened. */
		preheader?: string;
		/** The width of the card, in pixels. */
		width?: number;
		/** What the e-mail is about: a badge at the top of the card. */
		kind?: MailKind;
		/** Why the e-mail came, in the footer. Default `common.footer.why`. */
		reason?: string;
		/**
		 * Whether the footer says "Sent by {brand}" (`common.footer.sent-by`)
		 * instead of the bare name. Default: true when the catalogues have the
		 * key (`uiCatalogues` does for `en` and `fr`), so a project without it
		 * keeps building. `true` fails the build when the key is missing.
		 */
		sentBy?: boolean;
	}>(),
	// `sentBy` stays undefined, not false, when it is not passed.
	{ width: 600, sentBy: undefined },
);

if (typeof props.width !== 'number' || !Number.isFinite(props.width)) {
	throw new Error(
		'NxLayout: width must be a number known when the e-mail is built — a placeholder is filled only when it is sent',
	);
}

const { brand, css } = useUi('NxLayout');
// Read loosely: `t` and `locale` exist only when @softistx/mail-i18n is listed.
const globals: Record<string, unknown> =
	getCurrentInstance()?.appContext.config.globalProperties ?? {};
const lang =
	props.lang ?? (typeof globals.locale === 'string' ? globals.locale : 'en');
const dir = dirOf(globals);
const style = `@import "@maizzle/tailwindcss";\n${css}`;
const hasT = typeof globals.t === 'function';
// With @softistx/mail-i18n, the footer says why the e-mail came.
const why =
	props.reason ??
	(hasT
		? (globals.t as (key: string, args: object) => string)('common.footer.why', {
				brand: brand.name,
			})
		: null);
// The brand is a link when it has a url, so the message is cut around it.
const BRAND = '\u0000';
const sentByArgs = { brand: BRAND };
const sentByFallback = `Sent by ${BRAND}`;
/**
 * `sentBy` not passed: the line shows when the project's catalogues have
 * `common.footer.sent-by` (`has` of `@softistx/mail-i18n`), so a project
 * without it keeps building.
 */
function sentByDefault(): string | null {
	if (!hasT) {
		return (lang.split('-')[0]?.toLowerCase() ?? '') === 'en'
			? sentByFallback
			: null;
	}
	// An older `@softistx/mail-i18n` has no `has`: the key counts as absent.
	const has = globals.has;
	return typeof has === 'function' && has('common.footer.sent-by')
		? (globals.t as (key: string, args: object) => string)(
				'common.footer.sent-by',
				sentByArgs,
			)
		: null;
}
const sentByText =
	props.sentBy === undefined
		? sentByDefault()
		: props.sentBy
			? sharedMessage(globals, 'common.footer.sent-by', sentByFallback, sentByArgs)
			: null;
const sentByParts = sentByText === null ? null : sentByText.split(BRAND);
/**
 * An optional footer line: written when the project's catalogues have `key`
 * (`has` of `@softistx/mail-i18n`), else left out. Without the i18n plugin,
 * the English fallback in an `en` e-mail.
 */
function optionalMessage(
	key: string,
	fallback: string,
	args?: Record<string, unknown>,
): string | null {
	if (!hasT) {
		return (lang.split('-')[0]?.toLowerCase() ?? '') === 'en' ? fallback : null;
	}
	const has = globals.has;
	return typeof has === 'function' && has(key)
		? (globals.t as (key: string, args?: object) => string)(key, args)
		: null;
}
const helpLabel = brand.supportUrl
	? optionalMessage('common.footer.help', 'Need help? Contact us')
	: null;
const helpText = brand.supportUrl
	? optionalMessage('common.footer.help-text', `Need help? ${brand.supportUrl}`, {
			url: brand.supportUrl,
		})
	: null;
// Neither width nor height given: the old 120px width, proportional (classic
// Outlook reads the attribute, not the style). Otherwise `height` (default
// 32) is the logo's height, and `width` the image's own unless given.
const sized = brand.logo?.width !== undefined || brand.logo?.height !== undefined;
const logoWidth = brand.logo?.width ?? (sized ? undefined : 120);
const textOnly = resolveComponent('Plaintext');
const logoHeight = sized ? (brand.logo?.height ?? 32) : undefined;
const logoStyle = sized
  ? `height:${logoHeight}px;max-height:${logoHeight}px;border:0`
  : 'width:120px;height:auto;border:0';
</script>

<template>
  <Html :lang="lang" :dir="dir">
    <Head>
      <meta name="color-scheme" content="light dark">
      <meta name="supported-color-schemes" content="light dark">
      <style v-html="style"></style>
    </Head>
    <Body class="bg-paper nx-dark-bg-paper" :dir="dir">
      <Preheader v-if="preheader">{{ preheader }}</Preheader>
      <!-- Maizzle 6.4 keeps the preheader out of the plain-text version, where it used to be the first line: write it there again. Not a literal <Plaintext> tag, which the compatibility scan of `maizzle serve` reads as the HTML element that swallows the rest of the template. -->
      <component :is="textOnly" v-if="preheader"><p>{{ preheader }}</p></component>
      <table class="w-full bg-paper nx-dark-bg-paper font-sans" role="presentation" cellpadding="0" cellspacing="0" :dir="dir">
        <tr>
          <td align="center" class="px-4 py-10">
            <Container :width="width">
            <table class="w-full" role="presentation" cellpadding="0" cellspacing="0" :dir="dir">
              <tr>
                <td class="pb-6 text-left max-[600px]:pb-4">
                  <component :is="brand.url ? 'a' : 'span'" :href="brand.url" class="text-2xl font-semibold leading-8 text-foreground nx-dark-text-foreground no-underline">
                    <NxOptional v-if="brand.logo" :value="brand.logo.src">
                      <img v-if="brand.logo.darkSrc" :src="brand.logo.src" :width="logoWidth" :height="logoHeight" :style="logoStyle" :alt="brand.logo.alt ?? brand.name" class="max-w-full align-middle nx-light-only">
                      <img v-else :src="brand.logo.src" :width="logoWidth" :height="logoHeight" :style="logoStyle" :alt="brand.logo.alt ?? brand.name" class="max-w-full align-middle">
                      <img v-if="brand.logo.darkSrc" :src="brand.logo.darkSrc" :width="logoWidth" :height="logoHeight" :style="logoStyle" :alt="brand.logo.alt ?? brand.name" class="max-w-full align-middle nx-dark-only">
                    </NxOptional><NxOptional :value="brand.logo?.src ?? ''" negate>{{ brand.name }}</NxOptional>
                  </component>
                </td>
              </tr>
              <tr>
                <td class="rounded-xl border border-solid border-border nx-dark-border-border bg-card nx-dark-bg-card p-8 max-[600px]:p-6 text-base leading-6 text-card-foreground nx-dark-text-card-foreground shadow-[0_1px_2px_0_rgb(0_0_0/0.05)]">
                  <NxKindBadge v-if="kind" :kind="kind" />
                  <slot />
                </td>
              </tr>
              <tr>
                <td class="px-6 pt-6 text-center text-xs text-muted-foreground nx-dark-text-muted-foreground">
                  <slot name="footer">
                    <p v-if="why" class="m-0 mb-2">{{ why }}</p>
                  </slot>
                  <p class="m-0">
                    <template v-if="sentByParts">
                      {{ sentByParts[0] }}<a v-if="brand.url" :href="brand.url" class="text-muted-foreground nx-dark-text-muted-foreground underline">{{ brand.name }}</a><template v-else>{{ brand.name }}</template>{{ sentByParts[1] }}
                    </template>
                    <a v-else-if="brand.url" :href="brand.url" class="text-muted-foreground nx-dark-text-muted-foreground underline">{{ brand.name }}</a>
                    <template v-else>{{ brand.name }}</template>
                  </p>
                  <NxOptional v-if="brand.supportUrl && (helpLabel !== null || helpText !== null)" :value="brand.supportUrl">
                    <NotPlaintext v-if="helpLabel !== null">
                      <p class="m-0 mt-2"><NxLink :href="brand.supportUrl" underline>{{ helpLabel }}</NxLink></p>
                    </NotPlaintext>
                    <Plaintext v-if="helpText !== null">
                      <p>{{ helpText }}</p>
                    </Plaintext>
                  </NxOptional>
                </td>
              </tr>
            </table>
            </Container>
          </td>
        </tr>
      </table>
    </Body>
  </Html>
</template>
