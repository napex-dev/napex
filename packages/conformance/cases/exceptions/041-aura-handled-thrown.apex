try {
    throw new AuraHandledException('from apex');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
