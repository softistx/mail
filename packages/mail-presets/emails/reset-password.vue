<template>
  <NxLayout kind="action" :preheader="placeholder('preheader', t('reset-password.preheader'))" :reason="has('reset-password.reason') ? t('reset-password.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('reset-password.title') }}</NxTypography>
    <NxTypography>{{ t('common.greeting', { name: placeholder('name') }) }}</NxTypography>
    <NxTypography>{{ t('reset-password.body', { brand: brand.name }) }}</NxTypography>
    <NxButton :href="placeholder('link')">{{ t('reset-password.action') }}</NxButton>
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
