User me = [SELECT Username, TimeZoneSidKey, LocaleSidKey, IsActive, UserType FROM User WHERE Id = :UserInfo.getUserId()];
System.debug(me.IsActive);
System.debug(me.UserType);
System.debug(me.LocaleSidKey);
System.debug(me.TimeZoneSidKey);
System.debug(UserInfo.getUserName() == me.Username);
System.debug(UserInfo.getUserName().endsWith('@example.com'));
System.debug(UserInfo.getLastName());
