// DescribeFieldResult.getDefaultValueFormula: the default as the formula text, for a literal text, number and checkbox default, a formula default, a picklist and a field with none.
System.debug('text ' + Sb_Parent__c.Tier__c.getDescribe().getDefaultValueFormula());
System.debug('number ' + Sb_Parent__c.Level__c.getDescribe().getDefaultValueFormula());
System.debug('checkbox ' + Sb_Parent__c.Active__c.getDescribe().getDefaultValueFormula());
System.debug('formula ' + Sb_Place__c.Label__c.getDescribe().getDefaultValueFormula());
System.debug('formula value ' + Sb_Place__c.Label__c.getDescribe().getDefaultValue());
System.debug('none ' + Sb_Parent__c.Score__c.getDescribe().getDefaultValueFormula());
System.debug('none is null ' + (Sb_Parent__c.Score__c.getDescribe().getDefaultValueFormula() == null));
System.debug('picklist ' + Sb_Rule__c.Kind__c.getDescribe().getDefaultValueFormula());
System.debug('standard ' + Account.Name.getDescribe().getDefaultValueFormula());
