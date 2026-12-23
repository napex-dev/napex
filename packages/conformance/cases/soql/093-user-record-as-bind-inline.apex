List<String> out = new List<String>();
insert new Account(Name = 'Acme');
User userRecord = [SELECT Id FROM User WHERE Id = :UserInfo.getUserId()];
List<User> listOfUsers = new List<User>{ userRecord };
out.add('OwnerId = record ' + [SELECT Id FROM Account WHERE OwnerId = :userRecord].size());
out.add('CreatedById != record ' + [SELECT Id FROM Account WHERE CreatedById != :userRecord].size());
out.add('OwnerId IN list ' + [SELECT Id FROM Account WHERE OwnerId IN :listOfUsers].size());
out.add('CreatedById NOT IN list ' + [SELECT Id FROM Account WHERE CreatedById NOT IN :listOfUsers].size());
for (String s : out) System.debug(s);
