// A custom object whose default access is Public Read/Write, outside private by the default of a file that states no external model (Sb_Hist__c) or open as well (Sb_Open__c), and one that is private (Sb_Private__c), lists the Shares relationship: what its field and child object describe, and what the global describe, Type.forName, SOQL and DML know of the object.
for (Schema.SObjectType st : new List<Schema.SObjectType>{ Sb_Hist__c.SObjectType, Sb_Private__c.SObjectType, Sb_Open__c.SObjectType }) {
    String stem = String.valueOf(st).removeEnd('__c');
    System.debug('object ' + stem);
    Schema.ChildRelationship shares;
    for (Schema.ChildRelationship c : st.getDescribe().getChildRelationships()) {
        if (c.getRelationshipName() == 'Shares') shares = c;
    }
    if (shares == null) {
        System.debug('no Shares');
        continue;
    }
    System.debug('relationship ' + shares.getChildSObject() + ' ' + shares.getField() + ' cascade ' + shares.isCascadeDelete() + ' restricted ' + shares.isRestrictedDelete());
    Schema.DescribeFieldResult f = shares.getField().getDescribe();
    System.debug('field ' + f.getName() + ' ' + f.getLocalName() + ' ' + f.getLabel() + ' ' + f.getType() + ' ' + f.getSoapType() + ' ' + f.getRelationshipName() + ' order ' + f.getRelationshipOrder() + ' of ' + f.getSObjectType() + ' same ' + (f.getSObjectField() == shares.getField()) + ' ' + f.getCompoundFieldName() + ' ' + f.getInlineHelpText() + ' ' + f.getDefaultValue() + ' ' + f.getDefaultValueFormula() + ' ' + f.getPicklistValues().size());
    System.debug('field sizes ' + f.getLength() + ' ' + f.getPrecision() + ' ' + f.getScale() + ' ' + f.getDigits());
    System.debug('field access ' + f.isAccessible() + ' ' + f.isCreateable() + ' ' + f.isUpdateable() + ' ' + f.isPermissionable() + ' query ' + f.isFilterable() + ' ' + f.isSortable() + ' ' + f.isGroupable() + ' nillable ' + f.isNillable() + ' pointing ' + f.isNamePointing() + ' cascade ' + f.isCascadeDelete());
    System.debug('field flags ' + f.isCustom() + ' ' + f.isNameField() + ' ' + f.isRestrictedPicklist() + ' ' + f.isDefaultedOnCreate() + ' ' + f.isIdLookup() + ' ' + f.isDeprecatedAndHidden());
    System.debug('field referenceTo ' + f.getReferenceTo());
    Schema.DescribeSObjectResult d = shares.getChildSObject().getDescribe();
    System.debug('object ' + d.getName() + ' ' + d.getLocalName() + ' ' + d.getLabel() + ' ' + d.getLabelPlural() + ' ' + d.getKeyPrefix() + ' custom ' + d.isCustom() + ' ' + d.isCustomSetting());
    System.debug('object access ' + d.isAccessible() + ' ' + d.isQueryable() + ' ' + d.isCreateable() + ' ' + d.isUpdateable() + ' ' + d.isDeletable() + ' ' + d.isUndeletable() + ' search ' + d.isSearchable() + ' merge ' + d.isMergeable() + ' feed ' + d.isFeedEnabled() + ' hidden ' + d.isDeprecatedAndHidden());
    System.debug('object children ' + d.getChildRelationships().size() + ' record types ' + d.getRecordTypeInfos().size());
    Map<String, Schema.SObjectField> fields = d.fields.getMap();
    List<String> names = new List<String>(fields.keySet());
    names.sort();
    for (String name : names) {
        Schema.DescribeFieldResult x = fields.get(name).getDescribe();
        System.debug(x.getName() + ' ' + x.getLabel() + ' ' + x.getType() + ' ' + x.getLength() + ' ' + x.getRelationshipName() + ' ' + x.getReferenceTo() + ' ' + x.isAccessible() + x.isCreateable() + x.isUpdateable() + x.isNillable() + x.isDefaultedOnCreate() + x.isNamePointing() + x.isCascadeDelete() + x.isRestrictedPicklist());
        if (x.getType() == Schema.DisplayType.PICKLIST) {
            List<String> values = new List<String>();
            for (Schema.PicklistEntry p : x.getPicklistValues()) values.add(p.getValue() + '=' + p.getLabel() + ' ' + p.isDefaultValue());
            System.debug(x.getName() + ' values ' + String.join(values, ', '));
        }
    }
    Map<String, Schema.SObjectType> everything = Schema.getGlobalDescribe();
    System.debug('global ' + everything.containsKey((stem + '__share').toLowerCase()) + ' ' + everything.get(stem + '__Share'));
    System.debug('forName ' + Type.forName(stem + '__Share') + ' ' + Type.forName('Schema', stem + '__Share'));
    try { System.debug('newSObject ' + shares.getChildSObject().newSObject()); }
    catch (Exception e) { System.debug('newSObject ' + e.getTypeName() + ' ' + e.getMessage()); }
    try { System.debug('describeSObjects ' + Schema.describeSObjects(new List<String>{ stem + '__Share' })[0].getName()); }
    catch (Exception e) { System.debug('describeSObjects ' + e.getTypeName() + ' ' + e.getMessage()); }
    SObject rec = st.newSObject();
    rec.put('Name', 'shared');
    insert rec;
    try { System.debug('query ' + Database.query('SELECT AccessLevel, RowCause, ParentId FROM ' + stem + '__Share WHERE ParentId = \'' + rec.Id + '\'').size()); }
    catch (Exception e) { System.debug('query ' + e.getTypeName() + ' ' + e.getMessage()); }
    try { System.debug('subquery ' + Database.query('SELECT Id, (SELECT Id FROM Shares) FROM ' + stem + '__c WHERE Id = \'' + rec.Id + '\'')[0].getSObjects('Shares')); }
    catch (Exception e) { System.debug('subquery ' + e.getTypeName() + ' ' + e.getMessage()); }
    try {
        SObject row = ((Schema.SObjectType) shares.getChildSObject()).newSObject();
        row.put('ParentId', rec.Id);
        row.put('UserOrGroupId', [SELECT Id FROM Group WHERE Type = 'Organization' LIMIT 1].Id);
        row.put('AccessLevel', 'Read');
        Database.SaveResult r = Database.insert(row, false);
        System.debug('insert ' + r.isSuccess() + ' ' + (r.isSuccess() ? '' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage() + ' ' + r.getErrors()[0].getFields()));
    } catch (Exception e) { System.debug('insert ' + e.getTypeName() + ' ' + e.getMessage()); }
}
