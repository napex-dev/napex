// A Number field of a custom setting record cast to Integer, as dlrs does with `(Integer) Settings__c.getInstance().ScopeSize__c`: the static type of the field is Decimal, so the narrowing cast is allowed.
insert new Sb_Hier__c(SetupOwnerId = UserInfo.getOrganizationId(), Count__c = 7);
Integer a = (Integer) Sb_Hier__c.getOrgDefaults().Count__c;
System.debug('from defaults ' + a);
Integer b = (Integer) Sb_Hier__c.getInstance().Count__c;
System.debug('from instance ' + b);
Sb_Hier__c blank = new Sb_Hier__c();
Integer c = (Integer) blank.Count__c;
System.debug('from a new record ' + c);
Integer d = (Integer) Sb_Hier__c.getInstance(UserInfo.getUserId()).Count__c;
System.debug('from user ' + d);
Object o = Sb_Hier__c.getInstance().Count__c;
try {
    Integer e = (Integer) o;
    System.debug('from object ' + e);
} catch (Exception ex) {
    System.debug('from object: ' + ex.getTypeName() + ': ' + ex.getMessage());
}
