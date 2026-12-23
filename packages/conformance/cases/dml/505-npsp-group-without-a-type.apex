// A public group inserted with a Name alone: the Type it is given, and what a new record holds before the insert.
Group made = new Group(Name = 'Sb npsp group');
System.debug('1 new ' + made.Type + ' | newSObject ' + Group.SObjectType.newSObject(null, true).get('Type'));
Database.SaveResult r = Database.insert(made, false);
System.debug('2 ' + r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
System.debug('3 in memory ' + made.Type);
Group saved = [SELECT Type, DeveloperName, DoesIncludeBosses, DoesSendEmailToMembers FROM Group WHERE Name = 'Sb npsp group'];
System.debug('4 ' + saved.Type + ' | ' + saved.DeveloperName + ' | ' + saved.DoesIncludeBosses + ' | ' + saved.DoesSendEmailToMembers);
Database.SaveResult none = Database.insert(new Group(Name = 'Sb npsp group null', Type = null), false);
System.debug('5 explicit null ' + none.isSuccess() + (none.isSuccess() ? ' ' + [SELECT Type FROM Group WHERE Id = :none.getId()].Type : ' ' + none.getErrors()[0].getStatusCode() + ' | ' + none.getErrors()[0].getMessage()));
delete [SELECT Id FROM Group WHERE Name LIKE 'Sb npsp group%'];
