<template>
  <NxLayout kind="action" :preheader="placeholder('preheader', t('invitation.preheader', { organization: placeholder('organization'), brand: brand.name }))" :reason="has('invitation.reason') ? t('invitation.reason', { organization: placeholder('organization'), brand: brand.name }) : undefined">
    <NxTypography variant="headline-small">{{ t('invitation.title', { organization: placeholder('organization') }) }}</NxTypography>
    <NxTypography>{{ t('invitation.body', { inviter: placeholder('inviter'), organization: placeholder('organization'), brand: brand.name }) }}</NxTypography>
    <NxButton :href="placeholder('link')">{{ t('invitation.action') }}</NxButton>
    <Spacer class="h-3" />
    <NxTypography variant="caption">{{ t('invitation.expires', { expiresIn: placeholder('expiresIn') }) }}</NxTypography>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
  </NxLayout>
</template>
