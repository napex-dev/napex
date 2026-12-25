// Standard fields the platform keeps unique: a second row with the same value, against a stored row, within one call and on update.
Savepoint sp = Database.setSavepoint();
Id profileId = [SELECT Id FROM Profile WHERE Name = 'Chatter Free User'].Id;
String say(Database.SaveResult r) {
    if (r.isSuccess()) return 'saved';
    Database.Error e = r.getErrors()[0];
    return e.getStatusCode() + ' | ' + e.getMessage().replaceAll('\\b[a-zA-Z0-9]{5}0[a-zA-Z0-9]{12}\\b', '<id>') + ' | ' + e.getFields();
}
User person(String key) {
    return new User(LastName = 'Uq' + key, Alias = 'uq' + key, Email = 'uq' + key + '@example.com', Username = 'uq.' + key + '.q7x@example.com.sbuq', ProfileId = profileId,
        TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', CommunityNickname = 'uqnick' + key + 'q7x', FederationIdentifier = 'uqfed' + key + 'q7x');
}
User first = person('a');
System.debug('first ' + say(Database.insert(first, false)));
User sameName = person('b');
sameName.Username = first.Username;
System.debug('username ' + say(Database.insert(sameName, false)));
sameName.Username = first.Username.toUpperCase();
System.debug('username case ' + say(Database.insert(sameName, false)));
sameName.Username = UserInfo.getUserName();
System.debug('username of running user ' + say(Database.insert(sameName, false)).replace(UserInfo.getUserName(), '<me>'));
User nick = person('c');
nick.CommunityNickname = first.CommunityNickname;
System.debug('nickname ' + say(Database.insert(nick, false)));
User fed = person('d');
fed.FederationIdentifier = first.FederationIdentifier;
System.debug('federation ' + say(Database.insert(fed, false)));
User alias = person('e');
alias.Alias = first.Alias;
alias.Email = first.Email;
System.debug('alias and email ' + say(Database.insert(alias, false)));
User twinA = person('f');
User twinB = person('g');
twinB.Username = twinA.Username;
for (Database.SaveResult r : Database.insert(new List<User>{ twinA, twinB }, false)) System.debug('twins ' + say(r));
User mover = person('h');
System.debug('mover ' + say(Database.insert(mover, false)));
System.debug('update to taken ' + say(Database.update(new User(Id = mover.Id, Username = first.Username), false)));
System.debug('update to own ' + say(Database.update(new User(Id = first.Id, Username = first.Username), false)));
try {
    User again = person('i');
    again.Username = first.Username;
    insert again;
} catch (DmlException e) {
    System.debug('thrown ' + e.getDmlStatusCode(0) + ' ' + e.getDmlFieldNames(0) + ' | ' + e.getMessage().replaceAll('\\b[a-zA-Z0-9]{5}0[a-zA-Z0-9]{12}\\b', '<id>'));
}
for (String type : new List<String>{ 'Regular', 'Regular', 'Queue' }) {
    System.debug('group ' + type + ' ' + say(Database.insert(new Group(Name = 'Sb Uq', DeveloperName = 'Sb_Uq_Group', Type = type), false)));
}
System.debug('role ' + say(Database.insert(new UserRole(Name = 'Sb Uq A', DeveloperName = 'Sb_Uq_Role_Dn'), false)));
System.debug('role developer name ' + say(Database.insert(new UserRole(Name = 'Sb Uq B', DeveloperName = 'Sb_Uq_Role_Dn'), false)));
System.debug('role same name ' + say(Database.insert(new UserRole(Name = 'Sb Uq A', DeveloperName = 'Sb_Uq_Role_Other'), false)));
for (String type : new List<String>{ 'Queue', 'Regular' }) {
    System.debug('group again ' + type + ' ' + say(Database.insert(new Group(Name = 'Sb Uq other', DeveloperName = 'SB_UQ_GROUP', Type = type), false)));
}
System.debug('role developer name case ' + say(Database.insert(new UserRole(Name = 'Sb Uq C', DeveloperName = 'SB_UQ_ROLE_DN'), false)));
System.debug('permission set ' + say(Database.insert(new PermissionSet(Name = 'Sb_Uq_Set', Label = 'Sb Uq A'), false)));
System.debug('permission set name ' + say(Database.insert(new PermissionSet(Name = 'Sb_Uq_Set', Label = 'Sb Uq B'), false)));
User blankA = person('j');
User blankB = person('k');
blankA.CommunityNickname = null;
blankA.FederationIdentifier = null;
blankB.CommunityNickname = null;
blankB.FederationIdentifier = null;
System.debug('blank ' + say(Database.insert(blankA, false)) + ' ' + say(Database.insert(blankB, false)));
System.debug('nickname defaulted ' + [SELECT COUNT() FROM User WHERE Id IN (:blankA.Id, :blankB.Id) AND CommunityNickname != null]);
User cased = person('l');
cased.CommunityNickname = first.CommunityNickname.toUpperCase();
System.debug('nickname case ' + say(Database.insert(cased, false)));
User fedCase = person('m');
fedCase.FederationIdentifier = first.FederationIdentifier.toUpperCase();
System.debug('federation case ' + say(Database.insert(fedCase, false)));
System.debug('permission set name case ' + say(Database.insert(new PermissionSet(Name = 'SB_UQ_SET', Label = 'Sb Uq C'), false)));
System.debug('update username case ' + say(Database.update(new User(Id = mover.Id, Username = first.Username.toUpperCase()), false)));
Database.rollback(sp);
