<template>
  <NxLayout kind="success" :preheader="placeholder('preheader', t('invitation-accepted.preheader', { invitee: placeholder('invitee'), organization: placeholder('organization') }))" :reason="has('invitation-accepted.reason') ? t('invitation-accepted.reason', { invitee: placeholder('invitee'), organization: placeholder('organization') }) : undefined">
    <NxTypography variant="headline-small">{{ t('invitation-accepted.title', { invitee: placeholder('invitee'), organization: placeholder('organization') }) }}</NxTypography>
    <NxTypography>{{ t('invitation-accepted.body', { invitee: placeholder('invitee'), organization: placeholder('organization'), brand: brand.name }) }}</NxTypography>
    <NxButton :href="placeholder('link')">{{ t('invitation-accepted.action') }}</NxButton>
    <Spacer class="h-6" />
    <NxTypography variant="body-small" class="text-muted-foreground nx-dark-text-muted-foreground">
      {{ t('presets.link-fallback') }}
      <NxLink :href="placeholder('link')" underline>{{ placeholder('link') }}</NxLink>
    </NxTypography>
  </NxLayout>
</template>
