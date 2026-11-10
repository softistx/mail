<template>
  <NxLayout kind="action" :preheader="placeholder('preheader', t('confirm-new-email.preheader'))" :reason="has('confirm-new-email.reason') ? t('confirm-new-email.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('confirm-new-email.title') }}</NxTypography>
    <NxTypography>{{ t('common.greeting', { name: placeholder('name') }) }}</NxTypography>
    <NxTypography>{{ t('confirm-new-email.body', { brand: brand.name }) }}</NxTypography>
    <NxButton :href="placeholder('link')">{{ t('confirm-new-email.action') }}</NxButton>
    <Spacer class="h-3" />
    <NxTypography variant="caption">{{ t('presets.link-expires', { expiresIn: placeholder('expiresIn') }) }}</NxTypography>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
    <NxTypography variant="caption">{{ t('confirm-new-email.ignore') }}</NxTypography>
  </NxLayout>
</template>
