// A Location field has a latitude and a longitude field of its own, named <Field>__Latitude__s and __Longitude__s: described, written and read.
Map<String, Schema.SObjectField> fields = Sb_Place__c.SObjectType.getDescribe().fields.getMap();
for (String name : new List<String>{ 'geo__c', 'geo__latitude__s', 'geo__longitude__s' }) {
    System.debug(name + ' in describe ' + fields.containsKey(name));
    if (!fields.containsKey(name)) continue;
    Schema.DescribeFieldResult d = fields.get(name).getDescribe();
    System.debug(name + ' type ' + d.getType() + ' createable ' + d.isCreateable() + ' updateable ' + d.isUpdateable() + ' scale ' + d.getScale() + ' precision ' + d.getPrecision());
}
Sb_Place__c p = new Sb_Place__c(Name = 'A');
p.Geo__Latitude__s = 55.676098;
p.Geo__Longitude__s = 12.568337;
insert p;
Sb_Place__c back = [SELECT Geo__Latitude__s, Geo__Longitude__s FROM Sb_Place__c WHERE Id = :p.Id];
System.debug('latitude ' + back.Geo__Latitude__s);
System.debug('longitude ' + back.Geo__Longitude__s);
System.debug('get ' + back.get('Geo__Latitude__s'));
System.debug('put ' + (back.put('Geo__Longitude__s', 10.5) == null));
System.debug('after put ' + back.Geo__Longitude__s);
