List<String> names = new List<String>();
for (Schema.DisplayType t : Schema.DisplayType.values()) names.add(t.name());
System.debug(names.size());
System.debug(String.join(names, ','));
System.debug(Schema.DisplayType.JSON);
