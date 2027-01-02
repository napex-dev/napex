// Which of the objects the global describe lists have an EntityDefinition row.
List<String> names = new List<String>();
for (Schema.SObjectType t : Schema.getGlobalDescribe().values()) {
    String n = String.valueOf(t);
    if (!n.contains('__')) names.add(n);
}
names.sort();
Set<String> found = new Set<String>();
for (Integer i = 0; i < names.size(); i += 200) {
    List<String> chunk = new List<String>();
    for (Integer j = i; j < Math.min(i + 200, names.size()); j++) chunk.add(names[j]);
    for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :chunk]) found.add(e.QualifiedApiName);
}
List<String> missing = new List<String>();
for (String n : names) if (!found.contains(n)) missing.add(n);
System.debug(missing.size());
for (Integer i = 0; i < missing.size(); i += 20) {
    List<String> line = new List<String>();
    for (Integer j = i; j < Math.min(i + 20, missing.size()); j++) line.add(missing[j]);
    System.debug('no row ' + String.join(line, ' '));
}
