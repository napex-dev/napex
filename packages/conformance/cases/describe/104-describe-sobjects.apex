// Schema.describeSObjects: the list of describes in the order of the names, names in any case, an unknown name, null and empty lists, and the SObjectDescribeOptions overload.
List<String> out = new List<String>();
List<Schema.DescribeSObjectResult> r = Schema.describeSObjects(new List<String>{ 'account', 'SB_PARENT__C', 'Contact' });
out.add('1 ' + r.size() + ' ' + r[0].getName() + ' ' + r[1].getName() + ' ' + r[2].getName());
out.add('2 ' + r[1].getLabel() + ' ' + r[1].isCustom() + ' ' + r[0].fields.getMap().containsKey('name'));
out.add('3 ' + Schema.describeSObjects(new List<String>()).size());
try {
    Schema.describeSObjects(new List<String>{ 'Account', 'NoSuchThing__c' });
    out.add('4 no error');
} catch (Exception e) {
    out.add('4 ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    Schema.describeSObjects(null);
    out.add('5 no error');
} catch (Exception e) {
    out.add('5 ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    Schema.describeSObjects(new List<String>{ null });
    out.add('6 no error');
} catch (Exception e) {
    out.add('6 ' + e.getTypeName() + ' ' + e.getMessage());
}
for (Schema.SObjectDescribeOptions o : Schema.SObjectDescribeOptions.values()) {
    List<Schema.DescribeSObjectResult> d = Schema.describeSObjects(new List<String>{ 'Account', 'Sb_Parent__c' }, o);
    out.add('7 ' + o + ' ' + d.size() + ' ' + d[0].getName() + ' ' + d[1].getName() + ' ' + d[0].fields.getMap().containsKey('name') + ' ' + d[1].isCreateable());
}
List<Schema.DescribeSObjectResult> dup = Schema.describeSObjects(new List<String>{ 'Account', 'ACCOUNT' });
out.add('8 ' + dup.size() + ' ' + dup[0].getName() + ' ' + dup[1].getName());
for (String s : out) System.debug(s);
