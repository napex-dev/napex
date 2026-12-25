// What the custom setting and custom metadata methods say for a null name, owner or DeveloperName.
Id owner; String name; Object nothing;
List<String> out = new List<String>();
try { out.add('hier getInstance(Id) ' + Sb_Hier__c.getInstance(owner)); } catch (Exception e) { out.add('hier getInstance(Id) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('hier getValues(Id) ' + Sb_Hier__c.getValues(owner)); } catch (Exception e) { out.add('hier getValues(Id) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('list getInstance(String) ' + Sb_List__c.getInstance(name)); } catch (Exception e) { out.add('list getInstance(String) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('list getValues(String) ' + Sb_List__c.getValues(name)); } catch (Exception e) { out.add('list getValues(String) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('mdt getInstance(String) ' + Sb_Setting__mdt.getInstance(name)); } catch (Exception e) { out.add('mdt getInstance(String) ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String line : out) System.debug(line);
