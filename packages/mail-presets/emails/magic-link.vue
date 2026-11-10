<template>
  <NxLayout kind="action" :preheader="placeholder('preheader', t('magic-link.preheader'))" :reason="has('magic-link.reason') ? t('magic-link.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('magic-link.title', { brand: brand.name }) }}</NxTypography>
    <NxTypography>{{ t('magic-link.body') }}</NxTypography>
    <NxButton :href="placeholder('link')">{{ t('magic-link.action') }}</NxButton>
    <Spacer class="h-3" />
    <NxTypography variant="caption">{{ t('presets.link-expires', { expiresIn: placeholder('expiresIn') }) }}</NxTypography>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
    <NxTypography variant="caption">{{ t('common.footer.ignore') }}</NxTypography>
  </NxLayout>
</template>
