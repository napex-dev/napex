Id nothing = null;
try { System.debug('getInstance(null): ' + Sb_Hier__c.getInstance(nothing)); } catch (Exception e) { System.debug('getInstance(null): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('getValues(null): ' + Sb_Hier__c.getValues(nothing)); } catch (Exception e) { System.debug('getValues(null): ' + e.getTypeName() + ': ' + e.getMessage()); }
Id acc = '001000000000000AAA';
try { System.debug('getInstance(account id): ' + Sb_Hier__c.getInstance(acc)); } catch (Exception e) { System.debug('getInstance(account id): ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('getValues(account id): ' + Sb_Hier__c.getValues(acc)); } catch (Exception e) { System.debug('getValues(account id): ' + e.getTypeName() + ': ' + e.getMessage()); }
