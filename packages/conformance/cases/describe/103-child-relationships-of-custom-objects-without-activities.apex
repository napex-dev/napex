// What a custom object with no activities gets as children: Sb_Filt__c (public read/write) and Sb_Private__c (private). Compare describe/015 (Sb_Parent__c, activities on).
List<String> out = new List<String>();
for (String name : new List<String>{ 'Sb_Filt__c', 'Sb_Private__c' }) {
    List<String> rels = new List<String>();
    for (Schema.ChildRelationship child : Schema.describeSObjects(new List<String>{ name })[0].getChildRelationships()) {
        rels.add(child.getRelationshipName() + ':' + child.getChildSObject() + '.' + child.getField() + ' cascade ' + child.isCascadeDelete() + ' restricted ' + child.isRestrictedDelete());
    }
    rels.sort();
    out.add(name + ' ' + rels.size());
    for (String r : rels) out.add('  ' + r);
}
for (String s : out) System.debug(s);
