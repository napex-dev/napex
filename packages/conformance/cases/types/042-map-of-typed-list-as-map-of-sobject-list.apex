// A Map<Id, List<Sb_Child__c>> seen as a Map<Id, List<SObject>> and back: cast, instanceof, a later add of another SObject type.
List<String> out = new List<String>();
Id key = '001000000000001AAA';
Map<Id, List<Sb_Child__c>> typed = new Map<Id, List<Sb_Child__c>>{ key => new List<Sb_Child__c>{ new Sb_Child__c() } };
Object o = typed;
out.add('instanceof Map<Id, List<SObject>> ' + (o instanceof Map<Id, List<SObject>>));
out.add('instanceof Map<Id, List<Sb_Child__c>> ' + (o instanceof Map<Id, List<Sb_Child__c>>));
out.add('instanceof Map<Id, List<Sb_Parent__c>> ' + (o instanceof Map<Id, List<Sb_Parent__c>>));
out.add('instanceof Map<Id, List<Object>> ' + (o instanceof Map<Id, List<Object>>));
try { Map<Id, List<SObject>> w = (Map<Id, List<SObject>>) o; out.add('cast to SObject lists ok ' + w.size() + ' ' + w.get(key).size()); } catch (Exception e) { out.add('cast to SObject lists ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Map<Id, List<Sb_Parent__c>> w = (Map<Id, List<Sb_Parent__c>>) o; out.add('cast to Sb_Parent__c lists ok ' + w.size()); } catch (Exception e) { out.add('cast to Sb_Parent__c lists ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Map<Id, List<Object>> w = (Map<Id, List<Object>>) o; out.add('cast to Object lists ok ' + w.size()); } catch (Exception e) { out.add('cast to Object lists ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Map<Id, List<SObject>> w = (Map<Id, List<SObject>>) o; w.get(key).add(new Sb_Parent__c()); out.add('add Sb_Parent__c through the SObject view ok ' + w.get(key).size()); } catch (Exception e) { out.add('add Sb_Parent__c through the SObject view ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Map<Id, List<SObject>> w = (Map<Id, List<SObject>>) o; w.put(key, new List<SObject>{ new Sb_Parent__c() }); out.add('put a new list through the SObject view ok ' + typed.get(key).size()); } catch (Exception e) { out.add('put a new list through the SObject view ' + e.getTypeName() + ': ' + e.getMessage()); }

Map<Id, List<SObject>> wide = new Map<Id, List<SObject>>{ key => new List<SObject>{ new Sb_Child__c() } };
Object wo = wide;
out.add('wide instanceof Map<Id, List<Sb_Child__c>> ' + (wo instanceof Map<Id, List<Sb_Child__c>>));
out.add('wide instanceof Map<Id, List<SObject>> ' + (wo instanceof Map<Id, List<SObject>>));
try { Map<Id, List<Sb_Child__c>> n = (Map<Id, List<Sb_Child__c>>) wo; out.add('wide cast back ok ' + n.get(key).size()); } catch (Exception e) { out.add('wide cast back ' + e.getTypeName() + ': ' + e.getMessage()); }
wide.get(key).add(new Sb_Parent__c());
try { Map<Id, List<Sb_Child__c>> n = (Map<Id, List<Sb_Child__c>>) wo; out.add('wide with two types cast back ok ' + n.get(key).size()); } catch (Exception e) { out.add('wide with two types cast back ' + e.getTypeName() + ': ' + e.getMessage()); }
Map<Id, List<SObject>> emptyWide = new Map<Id, List<SObject>>();
Object eo = emptyWide;
try { Map<Id, List<Sb_Child__c>> n = (Map<Id, List<Sb_Child__c>>) eo; out.add('empty wide cast back ok ' + n.size()); } catch (Exception e) { out.add('empty wide cast back ' + e.getTypeName() + ': ' + e.getMessage()); }
Object made = Type.forName('Map<Id, List<Sb_Child__c>>').newInstance();
try { Map<Id, List<SObject>> w = (Map<Id, List<SObject>>) made; out.add('forName instance cast ok ' + w.size()); } catch (Exception e) { out.add('forName instance cast ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String s : out) System.debug(s);
