Sb_Setting__mdt a = Sb_Setting__mdt.getAll().get('Alpha');
System.debug(a.getSObjectType());
System.debug(a.get('Note__c'));
System.debug(a.isSet('Note__c'));
System.debug(Sb_Setting__mdt.SObjectType);
Sb_Setting__mdt g = Sb_Setting__mdt.getAll().get('Gamma_Empty');
System.debug(g.get('Count__c'));
