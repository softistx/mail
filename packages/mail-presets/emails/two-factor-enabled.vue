<template>
  <NxLayout kind="success" :preheader="placeholder('preheader', t('two-factor-enabled.preheader'))" :reason="has('two-factor-enabled.reason') ? t('two-factor-enabled.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('two-factor-enabled.title') }}</NxTypography>
    <NxTypography>{{ t('common.greeting', { name: placeholder('name') }) }}</NxTypography>
    <NxTypography>{{ t('two-factor-enabled.body', { brand: brand.name }) }}</NxTypography>
    <NxAlert variant="security" :lead="has('presets.not-you-lead') ? t('presets.not-you-lead') : undefined" :description="has('presets.not-you-lead') ? t('presets.not-you-action') : t('presets.not-you')" />
    <NxButton :href="placeholder('link')">{{ t('two-factor-enabled.action') }}</NxButton>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
  </NxLayout>
</template>
