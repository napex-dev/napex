Savepoint sbSp = Database.setSavepoint();
List<String> out = new List<String>();
Account a = new Account(Name = 'Addr Full', BillingStreet = '1 Main St', BillingCity = 'Springfield', BillingState = 'IL', BillingPostalCode = '62701', BillingCountry = 'United States', BillingLatitude = 39.78, BillingLongitude = -89.65);
Account empty = new Account(Name = 'Addr Empty');
insert new List<Account>{ a, empty };
for (Account r : [SELECT Name, BillingAddress, ShippingAddress FROM Account WHERE Id IN :new List<Id>{ a.Id, empty.Id } ORDER BY Name]) {
    Object v = r.get('BillingAddress');
    out.add(r.Name + ' instanceof Address ' + (v instanceof Address) + ' null ' + (v == null));
    out.add(r.Name + ' shipping null ' + (r.ShippingAddress == null));
    if (v instanceof Address) {
        Address addr = (Address) v;
        out.add(r.Name + ' street ' + addr.getStreet() + ' city ' + addr.getCity() + ' state ' + addr.getState() + ' postal ' + addr.getPostalCode() + ' country ' + addr.getCountry());
        out.add(r.Name + ' stateCode ' + addr.getStateCode() + ' countryCode ' + addr.getCountryCode());
        out.add(r.Name + ' lat ' + addr.getLatitude() + ' lng ' + addr.getLongitude() + ' accuracy ' + addr.getGeocodeAccuracy());
        out.add(r.Name + ' string ' + String.valueOf(addr));
        out.add(r.Name + ' Location instanceof ' + (((Object) addr) instanceof Location));
    }
}
Account notQueried = new Account(Name = 'x', BillingCity = 'Nowhere');
out.add('unqueried in memory ' + notQueried.BillingAddress);
try {
    Address bad = (Address) (Object) 'text';
    out.add('cast ok');
} catch (Exception e) {
    out.add('cast ' + e.getTypeName() + ' ' + e.getMessage());
}
Contact c = new Contact(LastName = 'Addr C', MailingCity = 'Aarhus');
insert c;
Address m = [SELECT MailingAddress FROM Contact WHERE Id = :c.Id].MailingAddress;
out.add('contact mailing city ' + m.getCity() + ' street ' + m.getStreet());
out.add('json ' + JSON.serialize(m));
for (String s : out) System.debug(s);
Database.rollback(sbSp);
