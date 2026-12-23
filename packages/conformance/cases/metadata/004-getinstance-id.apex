Sb_Setting__mdt a = Sb_Setting__mdt.getAll().get('Alpha');
Sb_Setting__mdt again = Sb_Setting__mdt.getInstance(a.Id);
System.debug(again.DeveloperName);
System.debug(again.Id == a.Id);
System.debug(String.valueOf(a.Id).startsWith('m00'));
System.debug(Sb_Setting__mdt.getInstance((Id) null) == null);
