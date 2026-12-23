for (String ns : new List<String>{ 'zzunknown', 'System', 'Schema', '', null, 'a__b' }) {
    try {
        System.debug('[' + ns + '] ' + UserInfo.isCurrentUserLicensed(ns));
    } catch (Exception e) {
        System.debug('[' + ns + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
