// DescribeFieldResult.getDefaultValue of a picklist whose entries are none the default, and of other kinds of field, and the cast of a null default to Boolean.
Object kind = Sb_Rule__c.Kind__c.getDescribe().getDefaultValue();
System.debug('picklist ' + kind);
System.debug('picklist is null ' + (kind == null));
Object checkbox = Sb_Parent__c.Active__c.getDescribe().getDefaultValue();
System.debug('checkbox ' + checkbox + ' ' + (checkbox instanceof Boolean));
Object text = Sb_Parent__c.Tier__c.getDescribe().getDefaultValue();
System.debug('text ' + text);
Object number1 = Sb_Parent__c.Level__c.getDescribe().getDefaultValue();
System.debug('number ' + number1);
Object plain = Sb_Parent__c.Score__c.getDescribe().getDefaultValue();
System.debug('no default ' + plain);
try {
    Boolean flipped = !((Boolean) Sb_Rule__c.Kind__c.getDescribe().getDefaultValue());
    System.debug('flipped ' + flipped);
} catch (Exception e) { System.debug('flip: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Boolean casted = (Boolean) Sb_Rule__c.Kind__c.getDescribe().getDefaultValue();
    System.debug('cast ' + casted);
} catch (Exception e) { System.debug('cast: ' + e.getTypeName() + ': ' + e.getMessage()); }
