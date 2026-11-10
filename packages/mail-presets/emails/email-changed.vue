<template>
  <NxLayout kind="security" :preheader="placeholder('preheader', t('email-changed.preheader'))" :reason="has('email-changed.reason') ? t('email-changed.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('email-changed.title') }}</NxTypography>
    <NxTypography>{{ t('common.greeting', { name: placeholder('name') }) }}</NxTypography>
    <NxTypography>{{ t('email-changed.body', { brand: brand.name, newEmail: placeholder('newEmail') }) }}</NxTypography>
    <NxAlert variant="security" :lead="has('presets.not-you-lead') ? t('presets.not-you-lead') : undefined" :description="has('presets.not-you-lead') ? t('presets.not-you-action') : t('presets.not-you')" />
    <NxButton :href="placeholder('link')">{{ t('email-changed.action') }}</NxButton>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
  </NxLayout>
</template>
