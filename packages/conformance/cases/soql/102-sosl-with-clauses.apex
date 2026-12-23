List<String> out = new List<String>();
insert new Account(Name = 'Searchable Co');
List<List<SObject>> r;
for (String q : new List<String>{
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name)',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH SPELL_CORRECTION = false',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH SPELL_CORRECTION = true',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH SNIPPET',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH DIVISION = \'Global\'',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH METADATA = \'LABELS\'',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH DATA CATEGORY Geography__c AT America__c',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH PricebookId = \'01s000000000000AAA\'',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) LIMIT 1',
  'FIND \'Searchable\' IN ALL FIELDS RETURNING Account(Name) WITH SPELL_CORRECTION = false LIMIT 1'
}) {
  try { r = Search.query(q); out.add(q.substringAfter('Account(Name)') + ' -> ' + r.size() + ' ' + r[0].size()); } catch (Exception e) { out.add(q.substringAfter('Account(Name)') + ' -> ' + e.getTypeName() + ' ' + e.getMessage()); }
}
try { r = [FIND 'Searchable' IN ALL FIELDS RETURNING Account(Name) WITH SPELL_CORRECTION = false]; out.add('inline ' + r.size()); } catch (Exception e) { out.add('inline ' + e.getTypeName() + ' ' + e.getMessage()); }
for (String s : out) System.debug(s);
