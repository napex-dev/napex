// A clone of the map getMap() gives: whether a key in another case still finds its field.
Map<String, Schema.SObjectField> m = Schema.SObjectType.Account.fields.getMap();
Map<String, Schema.SObjectField> c = m.clone();
System.debug('map ' + m.containsKey('Name') + ' ' + m.containsKey('NAME') + ' ' + (m.get('Name') != null));
System.debug('clone ' + c.containsKey('Name') + ' ' + c.containsKey('name') + ' ' + c.containsKey('NAME') + ' ' + (c.get('Name') != null));
System.debug('clone type ' + (c.containsKey('Name') ? String.valueOf(c.get('Name').getDescribe().getType()) : 'none'));
System.debug('keys ' + c.keySet().contains('name') + ' ' + c.keySet().contains('Name') + ' ' + (c.size() == m.size()));
Map<String, Schema.SObjectField> copy = new Map<String, Schema.SObjectField>(m);
System.debug('copy ' + copy.containsKey('Name') + ' ' + copy.containsKey('name'));
copy.putAll(m);
System.debug('putAll ' + copy.containsKey('Name'));
