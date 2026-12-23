Sb_Setting__mdt s = new Sb_Setting__mdt();
try { s.put('Count__c', 'abc'); System.debug('put1 ok ' + s.Count__c); } catch (Exception e) { System.debug('1 ' + e.getTypeName() + ':' + e.getMessage()); }
try { s.put('Nope__c', 'abc'); System.debug('put2 ok'); } catch (Exception e) { System.debug('2 ' + e.getTypeName() + ':' + e.getMessage()); }
try { s.put('Flag__c', 'abc'); System.debug('put3 ok ' + s.Flag__c); } catch (Exception e) { System.debug('3 ' + e.getTypeName() + ':' + e.getMessage()); }
try { s.put('Count__c', 5); System.debug('put4 ok ' + s.Count__c); } catch (Exception e) { System.debug('4 ' + e.getTypeName() + ':' + e.getMessage()); }
