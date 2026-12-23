List<String> out = new List<String>();
Sb_Parent__c p = new Sb_Parent__c(Name = 'P', Score__c = 1);
insert p;
insert new Sb_Child__c(Parent__c = p.Id);
Sb_Parent__c r = [SELECT Id, (SELECT Id FROM Children__r) FROM Sb_Parent__c WHERE Id = :p.Id];
try { out.add('known ' + r.getSObjects('Children__r').size()); } catch (Exception e) { out.add('known ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('case ' + r.getSObjects('children__r').size()); } catch (Exception e) { out.add('case ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('unknown ' + r.getSObjects('Nope__r')); } catch (Exception e) { out.add('unknown ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('null ' + r.getSObjects((String) null)); } catch (Exception e) { out.add('null ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('field ' + r.getSObjects('Name')); } catch (Exception e) { out.add('field ' + e.getTypeName() + ' ' + e.getMessage()); }
Sb_Parent__c plain = [SELECT Id FROM Sb_Parent__c WHERE Id = :p.Id];
try { out.add('not queried ' + plain.getSObjects('Children__r')); } catch (Exception e) { out.add('not queried ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('new ' + new Sb_Parent__c().getSObjects('Children__r')); } catch (Exception e) { out.add('new ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getSObject unknown ' + r.getSObject('Nope__r')); } catch (Exception e) { out.add('getSObject unknown ' + e.getTypeName() + ' ' + e.getMessage()); }
try { out.add('getSObject null ' + r.getSObject((String) null)); } catch (Exception e) { out.add('getSObject null ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
