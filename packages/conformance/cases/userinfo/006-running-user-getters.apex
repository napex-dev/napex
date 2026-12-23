User me = [SELECT Username, FirstName, LastName, Name, Email, ProfileId, UserRoleId FROM User WHERE Id = :UserInfo.getUserId()];
System.debug('username ' + (UserInfo.getUserName() == me.Username));
System.debug('first ' + UserInfo.getFirstName() + ' ' + (UserInfo.getFirstName() == me.FirstName));
System.debug('last ' + UserInfo.getLastName() + ' ' + (UserInfo.getLastName() == me.LastName));
System.debug('name ' + UserInfo.getName() + ' ' + (UserInfo.getName() == me.Name));
System.debug('email ' + (UserInfo.getUserEmail() == me.Email));
System.debug('profile ' + (UserInfo.getProfileId() == me.ProfileId));
System.debug('profile is admin ' + (UserInfo.getProfileId() == [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id));
System.debug('role ' + UserInfo.getUserRoleId());
