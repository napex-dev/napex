// A reference field whose target is an object the org does not list in its global describe (User points at Tooling-only objects such as IDEWorkspace): what describing it gives.
Map<String, Schema.SObjectType> everything = Schema.getGlobalDescribe();
Map<String, Schema.SObjectType> seen = new Map<String, Schema.SObjectType>();
List<String> outside = new List<String>();
for (Schema.SObjectField f : Schema.SObjectType.User.fields.getMap().values()) {
    Schema.DescribeFieldResult d = f.getDescribe();
    for (Schema.SObjectType t : d.getReferenceTo()) {
        String name = t.getDescribe().getName();
        if (!seen.containsKey(name)) {
            seen.put(name, t);
            if (!everything.containsKey(name.toLowerCase())) outside.add(d.getName() + ' -> ' + name);
        }
    }
}
outside.sort();
for (String s : outside) System.debug('outside ' + s);
System.debug('referenced ' + seen.size());
for (String s : outside) {
    String name = s.substringAfter(' -> ');
    Schema.DescribeSObjectResult r = seen.get(name).getDescribe();
    System.debug(name + ' label=' + r.getLabel() + ' prefix=' + r.getKeyPrefix() + ' custom=' + r.isCustom() + ' accessible=' + r.isAccessible() + ' fields=' + r.fields.getMap().size() + ' localName=' + r.getLocalName());
}
