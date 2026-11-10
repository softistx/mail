<template>
  <NxLayout kind="security" :preheader="placeholder('preheader', t('account-deleted.preheader'))" :reason="has('account-deleted.reason') ? t('account-deleted.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('account-deleted.title') }}</NxTypography>
    <NxTypography>{{ t('common.greeting', { name: placeholder('name') }) }}</NxTypography>
    <NxTypography>{{ t('account-deleted.body', { brand: brand.name }) }}</NxTypography>
    <NxAlert variant="security" :lead="has('presets.not-you-lead') ? t('presets.not-you-lead') : undefined" :description="has('presets.not-you-lead') ? t('presets.not-you-action') : t('presets.not-you')" />
    <NxButton :href="placeholder('link')">{{ t('account-deleted.action') }}</NxButton>
    <Spacer class="h-3" />
    <NxTypography variant="caption">{{ t('account-deleted.expires', { expiresIn: placeholder('expiresIn') }) }}</NxTypography>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
  </NxLayout>
</template>
