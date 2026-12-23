if (FeatureManagement.checkPermission('Sb_Perm')) {
    System.debug('gated: on');
} else {
    System.debug('gated: off');
}
Boolean b = FeatureManagement.checkPermission('Sb_Perm') && !FeatureManagement.checkPermission('Nope');
System.debug(b);
