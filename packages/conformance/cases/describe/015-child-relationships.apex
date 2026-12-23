List<String> out = new List<String>();
List<String> rels = new List<String>();
for (Schema.ChildRelationship child : Sb_Parent__c.SObjectType.getDescribe().getChildRelationships()) {
    rels.add(child.getRelationshipName() + ':' + child.getChildSObject() + '.' + child.getField() + ' cascade ' + child.isCascadeDelete() + ' restricted ' + child.isRestrictedDelete());
}
rels.sort();
out.add('Sb_Parent__c ' + rels.size());
for (String r : rels) out.add('  ' + r);
Integer named = 0;
Integer unnamed = 0;
Boolean contacts = false;
Boolean opportunities = false;
for (Schema.ChildRelationship child : Account.SObjectType.getDescribe().getChildRelationships()) {
    if (child.getRelationshipName() == null) unnamed++; else named++;
    if (child.getRelationshipName() == 'Contacts') {
        contacts = true;
        out.add('Contacts child ' + child.getChildSObject() + ' field ' + child.getField() + ' label ' + child.getChildSObject().getDescribe().getLabel() + ' cascade ' + child.isCascadeDelete() + ' deprecated ' + child.isDeprecatedAndHidden());
    }
    if (child.getRelationshipName() == 'Opportunities') opportunities = true;
}
out.add('Account named>0 ' + (named > 0) + ' unnamed>0 ' + (unnamed > 0) + ' contacts ' + contacts + ' opportunities ' + opportunities);
List<String> childRels = new List<String>();
for (Schema.ChildRelationship child : Sb_Child__c.SObjectType.getDescribe().getChildRelationships()) childRels.add(String.valueOf(child.getRelationshipName()));
childRels.sort();
out.add('Sb_Child__c ' + childRels);
out.add('same list twice ' + (Account.SObjectType.getDescribe().getChildRelationships().size() == Schema.describeSObjects(new List<String>{ 'Account' })[0].getChildRelationships().size()));
for (String s : out) System.debug(s);
