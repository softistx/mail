<template>
  <NxLayout kind="action" :preheader="placeholder('preheader', t('sign-in-code.preheader'))" :reason="has('sign-in-code.reason') ? t('sign-in-code.reason', { brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('sign-in-code.title') }}</NxTypography>
    <NxTypography>{{ t('sign-in-code.body', { brand: brand.name }) }}</NxTypography>
    <NxCode>{{ placeholder('code') }}</NxCode>
    <NxTypography variant="caption" class="mb-4">{{ t('presets.code-expires', { expiresIn: placeholder('expiresIn') }) }}</NxTypography>
    <NxTypography variant="caption">{{ t('sign-in-code.ignore') }}</NxTypography>
  </NxLayout>
</template>
