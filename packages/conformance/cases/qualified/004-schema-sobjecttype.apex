// A source class named SObjectType does not capture Schema.SObjectType.
Schema.SObjectType t = Schema.Account.SObjectType;
System.debug(t.getDescribe().getName());
Object o = t;
System.debug(o instanceof Schema.SObjectType);
Schema.SObjectType c = (Schema.SObjectType) o;
System.debug(c.getDescribe().getName());
System.debug(Schema.SObjectType.class == Schema.SObjectType.class);
System.debug(SObjectType.class == Schema.SObjectType.class);
System.debug(Schema.getGlobalDescribe().get('Account') == t);
System.debug(SObjectType.tag());
