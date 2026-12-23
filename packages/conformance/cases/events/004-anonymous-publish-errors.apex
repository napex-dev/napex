try {
    EventBus.publish((SObject) null);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    EventBus.publish((List<SObject>) null);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
