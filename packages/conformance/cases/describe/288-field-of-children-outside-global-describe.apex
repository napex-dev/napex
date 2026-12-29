// The field of a child relationship whose object getGlobalDescribe() does not list describes as any reference field does, although the running user cannot reach it (cases describe/286).
Set<String> outside = new Set<String>{ 'ActivityRecurrence2', 'ActivityRecurrence2Exception', 'CollabDocumentMetricRecord', 'CollabTemplateMetricRecord', 'CollabUserEngmtRecordLink', 'FileBasedDataImport' };
Map<String, Schema.SObjectField> found = new Map<String, Schema.SObjectField>();
for (Schema.SObjectType parent : new List<Schema.SObjectType>{ Account.SObjectType, Contact.SObjectType, Opportunity.SObjectType }) {
    for (Schema.ChildRelationship c : parent.getDescribe().getChildRelationships()) {
        String child = String.valueOf(c.getChildSObject());
        if (outside.contains(child)) found.put(child + '.' + c.getField(), c.getField());
    }
}
List<String> keys = new List<String>(found.keySet());
keys.sort();
for (String key : keys) {
    Schema.SObjectField token = found.get(key);
    Schema.DescribeFieldResult d = token.getDescribe();
    System.debug(key + ' ' + token + ' ' + d.getName() + ' ' + d.getLocalName() + ' ' + d.getLabel() + ' ' + d.getType() + ' ' + d.getSoapType() + ' ' + d.getRelationshipName() + ' order ' + d.getRelationshipOrder() + ' of ' + d.getSObjectType() + ' ' + d.getSObjectType().getDescribe().getName() + ' same ' + (d.getSObjectField() == token) + ' ' + d.getCompoundFieldName() + ' ' + d.getInlineHelpText() + ' ' + d.getDefaultValue() + ' ' + d.getDefaultValueFormula() + ' ' + d.getPicklistValues().size());
    System.debug(key + ' sizes ' + d.getLength() + ' ' + d.getPrecision() + ' ' + d.getScale() + ' ' + d.getDigits());
    System.debug(key + ' access ' + d.isAccessible() + d.isCreateable() + d.isUpdateable() + d.isPermissionable() + ' query ' + d.isFilterable() + d.isSortable() + d.isGroupable() + ' nillable ' + d.isNillable() + ' pointing ' + d.isNamePointing() + ' cascade ' + d.isCascadeDelete());
    System.debug(key + ' flags ' + d.isCustom() + d.isNameField() + d.isRestrictedPicklist() + d.isExternalId() + d.isUnique() + d.isCaseSensitive() + d.isAutoNumber() + d.isCalculated() + d.isDefaultedOnCreate() + d.isIdLookup() + d.isEncrypted() + d.isDeprecatedAndHidden());
    List<String> standard = new List<String>();
    for (Schema.SObjectType target : d.getReferenceTo()) {
        if (!String.valueOf(target).contains('__')) standard.add(String.valueOf(target));
    }
    System.debug(key + ' referenceTo ' + standard.size() + ' ' + String.join(standard, ','));
}
for (Schema.ChildRelationship c : Sb_Parent__c.SObjectType.getDescribe().getChildRelationships()) {
    String child = String.valueOf(c.getChildSObject());
    if (!outside.contains(child)) continue;
    Schema.DescribeFieldResult d = c.getField().getDescribe();
    Set<String> targets = new Set<String>();
    for (Schema.SObjectType target : d.getReferenceTo()) targets.add(String.valueOf(target));
    System.debug(child + ' custom ' + d.getName() + ' ' + d.getLocalName() + ' ' + d.getLabel() + ' ' + targets.contains('Sb_Parent__c') + targets.contains('Sb_Alert__c') + targets.contains('Sb_Hier__c') + targets.contains('Sb_Event__e') + targets.contains('Sb_KinOne__mdt'));
}
