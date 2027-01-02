// Each field of EntityDefinition selected on its own for a standard and a custom object: its value, or the refusal.
String shown(Object v) {
    if (v == null) return 'null';
    if (v instanceof Datetime) return 'a Datetime';
    String s = String.valueOf(v);
    if (s.contains('@')) return s.substringAfterLast('.').substringBefore('@') + '@..';
    s = s.replaceAll('005[a-zA-Z0-9]{12,15}', '005..');
    if (s.startsWith('01I')) return '01I.. ' + s.length();
    return s.replaceAll('01I[a-zA-Z0-9]{12,15}', '01I..').replaceAll('/a[0-9a-zA-Z]{2}([/?"]|$)', '/a..$1');
}
List<String> fields = new List<String>(EntityDefinition.SObjectType.getDescribe().fields.getMap().keySet());
fields.sort();
System.debug(String.join(fields, ','));
fields.remove(fields.indexOf('lastmodifiedbyid'));
fields.remove(fields.indexOf('lastmodifieddate'));
for (String f : fields) {
    try {
        List<String> values = new List<String>();
        for (EntityDefinition e : Database.query('SELECT ' + f + ' FROM EntityDefinition WHERE QualifiedApiName IN (\'Account\', \'Sb_Open__c\') ORDER BY QualifiedApiName')) {
            Object v = e.get(f);
            values.add(f == 'keyprefix' && values.size() == 1 && v != null ? 'a.. ' + String.valueOf(v).length() : shown(v));
        }
        System.debug(f + ' = ' + String.join(values, ' | '));
    } catch (Exception x) {
        System.debug(f + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
