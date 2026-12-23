Schema.PicklistEntry first = Account.Type.getDescribe().getPicklistValues()[0];
System.debug(first.value);
System.debug(first.label);
System.debug(first.active);
System.debug(first.defaultValue);
