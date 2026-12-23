List<Schema.PicklistEntry> entries = Account.Type.getDescribe().getPicklistValues();
System.debug(entries.size());
Schema.PicklistEntry first = entries[0];
System.debug(first.getValue() + ' / ' + first.getLabel() + ' / ' + first.isActive() + ' / ' + first.isDefaultValue());
List<String> values = new List<String>();
for (Schema.PicklistEntry e : entries) values.add(e.getValue());
System.debug(values);
List<String> labels = new List<String>();
for (Schema.PicklistEntry e : Account.Industry.getDescribe().getPicklistValues()) labels.add(e.getLabel());
System.debug(labels.size());
System.debug(labels[0] + ' ' + labels[labels.size() - 1]);
Boolean anyDefault = false;
for (Schema.PicklistEntry e : Opportunity.StageName.getDescribe().getPicklistValues()) {
  System.debug(e.getValue() + ' ' + e.isActive() + ' ' + e.isDefaultValue());
}
System.debug(Account.Name.getDescribe().getPicklistValues());
System.debug(Account.Name.getDescribe().getPicklistValues().isEmpty());
System.debug(Account.ParentId.getDescribe().getPicklistValues().size());
try {
  System.debug(entries[999]);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
