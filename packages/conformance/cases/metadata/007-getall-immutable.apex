Sb_Setting__mdt a = Sb_Setting__mdt.getAll().get('Alpha');
try {
    a.Note__c = 'changed';
    System.debug('assigned');
} catch (Exception e) {
    System.debug(e.getTypeName());
    System.debug(e.getMessage());
}
System.debug(Sb_Setting__mdt.getAll().get('Alpha').Note__c);
