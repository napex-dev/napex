// Type.isAssignableFrom: whether a value of the argument's type can be assigned to the receiver's.
System.debug('object<-string ' + Object.class.isAssignableFrom(String.class));
System.debug('string<-object ' + String.class.isAssignableFrom(Object.class));
System.debug('string<-string ' + String.class.isAssignableFrom(String.class));
System.debug('integer<-long ' + Integer.class.isAssignableFrom(Long.class));
System.debug('long<-integer ' + Long.class.isAssignableFrom(Integer.class));
System.debug('decimal<-integer ' + Decimal.class.isAssignableFrom(Integer.class));
System.debug('sobject<-account ' + SObject.class.isAssignableFrom(Account.class));
System.debug('account<-sobject ' + Account.class.isAssignableFrom(SObject.class));
System.debug('account<-contact ' + Account.class.isAssignableFrom(Contact.class));
System.debug('base<-child ' + Sb_AssignBase.class.isAssignableFrom(Sb_AssignChild.class));
System.debug('child<-base ' + Sb_AssignChild.class.isAssignableFrom(Sb_AssignBase.class));
System.debug('marker<-child ' + Sb_AssignBase.Marker.class.isAssignableFrom(Sb_AssignChild.class));
System.debug('child<-marker ' + Sb_AssignChild.class.isAssignableFrom(Sb_AssignBase.Marker.class));
System.debug('object<-child ' + Object.class.isAssignableFrom(Sb_AssignChild.class));
Type listObject = Type.forName('List<Object>');
Type listString = Type.forName('List<String>');
System.debug('list-object<-list-string ' + listObject.isAssignableFrom(listString));
System.debug('list-string<-list-object ' + listString.isAssignableFrom(listObject));
System.debug('list-string<-list-string ' + listString.isAssignableFrom(listString));
System.debug('object<-list ' + Object.class.isAssignableFrom(listString));
System.debug('list<-set ' + listString.isAssignableFrom(Type.forName('Set<String>')));
try {
    System.debug('null ' + Account.class.isAssignableFrom(null));
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
