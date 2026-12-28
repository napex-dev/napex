// variant: org-wide-email
// A single email sent from an org-wide address: which sender its EmailMessage keeps. The address and its name are printed as comparisons only.
String shape(String s, OrgWideEmailAddress owa) {
    if (s == null) return 'null';
    return 'address ' + s.equals(owa.Address) + ', address in lower case ' + s.equals(owa.Address.toLowerCase())
        + ', display name ' + s.equals(owa.DisplayName) + ', my email ' + s.equalsIgnoreCase(UserInfo.getUserEmail())
        + ', my name ' + s.equals(UserInfo.getName()) + ', blank ' + String.isBlank(s);
}

List<OrgWideEmailAddress> held = [SELECT Id, Address, DisplayName FROM OrgWideEmailAddress];
System.debug('org-wide addresses ' + held.size());
OrgWideEmailAddress owa = held[0];
System.debug('address in lower case ' + owa.Address.equals(owa.Address.toLowerCase()));
System.debug('address is mine ' + owa.Address.equalsIgnoreCase(UserInfo.getUserEmail()));
System.debug('display name blank ' + String.isBlank(owa.DisplayName));
System.debug('display name is mine ' + (owa.DisplayName == UserInfo.getName()));

Account a = new Account(Name = 'Mail From Org Wide');
insert a;
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
m.setToAddresses(new List<String>{ 'sandbar-nobody@example.com' });
m.setPlainTextBody('See Spot run.');
m.setSubject('from the organisation');
m.setWhatId(a.Id);
m.setOrgWideEmailAddressId(owa.Id);
Messaging.SendEmailResult r = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m }, false)[0];
System.debug('success ' + r.isSuccess());
if (!r.isSuccess()) System.debug(r.getErrors()[0].getStatusCode().name());

for (EmailMessage e : [SELECT FromAddress, FromName, ValidatedFromAddress FROM EmailMessage WHERE RelatedToId = :a.Id]) {
    System.debug('FromAddress: ' + shape(e.FromAddress, owa));
    System.debug('FromName: ' + shape(e.FromName, owa));
    System.debug('ValidatedFromAddress: ' + shape(e.ValidatedFromAddress, owa));
}
