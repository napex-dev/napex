Map<String, Sb_Setting__mdt> m = Sb_Setting__mdt.getAll();
m.put('Extra', new Sb_Setting__mdt());
System.debug(m.size());
System.debug(Sb_Setting__mdt.getAll().size());
m.remove('Alpha');
System.debug(m.size());
System.debug(Sb_Setting__mdt.getAll().size());
