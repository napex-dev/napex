Sb_Setting__mdt a = Sb_Setting__mdt.getAll().get('Alpha');
try {
    a.Note__c = 'changed';
    System.debug('assigned');
} catch (System.FinalException e) {
    System.debug('final ' + e.getMessage());
} catch (Exception e) {
    System.debug('other ' + e.getTypeName());
}
System.debug('after');
