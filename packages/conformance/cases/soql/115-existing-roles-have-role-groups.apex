// Every role the org already holds has its role groups: count them per role, with no role named.
Map<Id, Map<String, Integer>> perRole = new Map<Id, Map<String, Integer>>();
for (UserRole r : [SELECT Id FROM UserRole]) perRole.put(r.Id, new Map<String, Integer>());
System.debug('roles ' + perRole.size());
for (Group g : [SELECT Type, RelatedId, Name, DeveloperName FROM Group WHERE RelatedId IN :perRole.keySet()]) {
    Map<String, Integer> m = perRole.get(g.RelatedId);
    m.put(g.Type, (m.containsKey(g.Type) ? m.get(g.Type) : 0) + 1);
}
Map<String, Integer> shapes = new Map<String, Integer>();
for (Map<String, Integer> m : perRole.values()) {
    List<String> keys = new List<String>(m.keySet());
    keys.sort();
    List<String> parts = new List<String>();
    for (String k : keys) parts.add(k + '=' + m.get(k));
    String shape = String.join(parts, ',');
    shapes.put(shape, (shapes.containsKey(shape) ? shapes.get(shape) : 0) + 1);
}
List<String> shapeKeys = new List<String>(shapes.keySet());
shapeKeys.sort();
for (String k : shapeKeys) System.debug('shape ' + k + ' x' + shapes.get(k));
System.debug('role groups ' + [SELECT COUNT() FROM Group WHERE Type = 'Role']);
System.debug('role and subordinates groups ' + [SELECT COUNT() FROM Group WHERE Type = 'RoleAndSubordinates']);
System.debug('internal groups ' + [SELECT COUNT() FROM Group WHERE Type = 'RoleAndSubordinatesInternal']);
System.debug('every role group has no name ' + ([SELECT COUNT() FROM Group WHERE Type = 'Role' AND Name != null] == 0));
Set<String> roleNames = new Set<String>();
for (UserRole r : [SELECT DeveloperName FROM UserRole]) roleNames.add(r.DeveloperName);
Integer matching = 0;
for (Group g : [SELECT DeveloperName FROM Group WHERE Type = 'Role']) if (roleNames.contains(g.DeveloperName)) matching++;
System.debug('role group of a role by the role developer name ' + (matching == [SELECT COUNT() FROM Group WHERE Type = 'Role']));
