Sb_Setting__mdt s = new Sb_Setting__mdt(DeveloperName = 'Dml_One', MasterLabel = 'Dml One');
try { insert s; } catch (Exception e) { System.debug(e.getTypeName() + ':' + e.getMessage()); }
