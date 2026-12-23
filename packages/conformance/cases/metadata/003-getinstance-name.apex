Sb_Setting__mdt b = Sb_Setting__mdt.getInstance('Beta');
System.debug(b.DeveloperName);
System.debug(b.Count__c);
System.debug(Sb_Setting__mdt.getInstance('beta') == null);
System.debug(Sb_Setting__mdt.getInstance('Missing') == null);
System.debug(Sb_Setting__mdt.getInstance('Beta') === Sb_Setting__mdt.getInstance('Beta'));
System.debug(Sb_Setting__mdt.getAll().get('Beta') === Sb_Setting__mdt.getAll().get('Beta'));
