try {
    throw new AuraHandledException('x');
} catch (AuraHandledException e) {
    System.debug('aura catch');
} catch (LimitException e) {
    System.debug('limit catch');
}
