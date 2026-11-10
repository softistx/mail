<template>
  <NxLayout kind="action" :preheader="placeholder('preheader', t('confirm-action.preheader'))" :reason="has('confirm-action.reason') ? t('confirm-action.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('confirm-action.title') }}</NxTypography>
    <NxTypography>{{ t('common.greeting', { name: placeholder('name') }) }}</NxTypography>
    <NxTypography>{{ t('confirm-action.body', { brand: brand.name }) }}</NxTypography>
    <NxCode>{{ placeholder('code') }}</NxCode>
    <NxTypography variant="caption" class="mb-4">{{ t('presets.code-expires', { expiresIn: placeholder('expiresIn') }) }}</NxTypography>
    <NxTypography>{{ t('confirm-action.warning') }}</NxTypography>
    <NxButton :href="placeholder('link')">{{ t('confirm-action.action') }}</NxButton>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
  </NxLayout>
</template>
