Map<String, Sb_List__c> all = Sb_List__c.getAll();
try { all.put('two', new Sb_List__c(Name = 'two')); System.debug('put ok: ' + all.size()); } catch (Exception e) { System.debug('put: ' + e.getTypeName() + ': ' + e.getMessage()); }
