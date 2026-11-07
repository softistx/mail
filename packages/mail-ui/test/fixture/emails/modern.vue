<!--
  The modern look: the four button sizes in every variant, a link with and
  without its underline, an OTP code, and a kind badge in each kind.
-->
<template>
  <NxLayout kind="security">
    <NxTypography variant="headline-small">New sign-in</NxTypography>
    <NxCode>{{ placeholder('code') }}</NxCode>
    <NxButton :href="placeholder('link')" size="xs">Size xs</NxButton>
    <NxButton :href="placeholder('link')" size="sm">Size sm</NxButton>
    <NxButton :href="placeholder('link')">Size default</NxButton>
    <NxButton :href="placeholder('link')" size="lg">Size lg</NxButton>
    <NxButton :href="placeholder('link')" variant="tonal">Tonal one</NxButton>
    <NxButton :href="placeholder('link')" variant="outlined">Outlined one</NxButton>
    <NxButton :href="placeholder('link')" variant="link">Link one</NxButton>
    <NxButton :href="placeholder('link')" variant="outlined" size="xs">Outlined xs</NxButton>
    <NxButton :href="placeholder('link')" variant="outlined" size="sm">Outlined sm</NxButton>
    <NxButton :href="placeholder('link')" variant="outlined" size="lg">Outlined lg</NxButton>
    <NxButton :href="placeholder('link')" variant="tonal" color="success">Tonal success</NxButton>
    <NxButton :href="placeholder('link')" variant="outlined" color="warning">Outlined warning</NxButton>
    <NxButton :href="placeholder('link')" variant="link" color="error">Link error</NxButton>
    <NxButton :href="placeholder('link')" variant="tonal" color="info">Tonal info</NxButton>
    <NxButton :href="placeholder('link')" variant="tonal" color="warning">Tonal warning</NxButton>
    <NxButton :href="placeholder('link')" variant="tonal" color="error">Tonal error</NxButton>
    <NxAlert variant="security" title="Security alert" description="Check your account." />
    <NxAlert variant="security" lead="Not you?" description="Secure your account." />
    <NxLink href="https://acme.example/help">Plain link</NxLink>
    <NxLink href="https://acme.example/help" underline>Underlined link</NxLink>
    <NxTypography variant="caption">If you did not ask for this, ignore it.</NxTypography>
    <NxKindBadge kind="success" />
    <NxKindBadge kind="action" />
    <NxKindBadge kind="action" glyph="+" />
  </NxLayout>
</template>
