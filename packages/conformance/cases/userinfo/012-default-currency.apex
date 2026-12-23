try {
    System.debug('default currency ' + UserInfo.getDefaultCurrency());
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
System.debug('iso ' + UserInfo.isMultiCurrencyOrganization());
