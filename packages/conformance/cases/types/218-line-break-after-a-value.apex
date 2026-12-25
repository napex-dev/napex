Object o = Account.SObjectType
    .getDescribe()
    .getName();
System.debug(o);
String s = String.valueOf(1)
    .trim();
System.debug(System.LoggingLevel.DEBUG
    .name() + s
    .length());
