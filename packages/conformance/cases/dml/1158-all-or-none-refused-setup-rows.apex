// An all-or-none statement with two refused rows of the setup objects: which rows the DmlException reports, on delete (roles that others report to, the groups of roles) and on insert of a role group.
String say(Exception e) {
    DmlException d = (DmlException) e;
    List<String> rows = new List<String>();
    for (Integer i = 0; i < d.getNumDml(); i++) rows.add(d.getDmlIndex(i) + ' ' + d.getDmlType(i) + ' ' + d.getDmlMessage(i).split('\n')[0]);
    return d.getNumDml() + ' [' + String.join(rows, ' ; ') + ']';
}
Savepoint sp = Database.setSavepoint();
UserRole one = new UserRole(Name = 'Sb Aon One', DeveloperName = 'Sb_Aon_One');
UserRole two = new UserRole(Name = 'Sb Aon Two', DeveloperName = 'Sb_Aon_Two');
insert new List<UserRole>{ one, two };
UserRole kidOne = new UserRole(Name = 'Sb Aon Kid One', DeveloperName = 'Sb_Aon_Kid_One', ParentRoleId = one.Id);
UserRole kidTwo = new UserRole(Name = 'Sb Aon Kid Two', DeveloperName = 'Sb_Aon_Kid_Two', ParentRoleId = two.Id);
insert new List<UserRole>{ kidOne, kidTwo };
try { delete new List<UserRole>{ one, two }; System.debug('1 deleted'); } catch (Exception e) { System.debug('1 ' + say(e)); }
List<Group> owned = [SELECT Id FROM Group WHERE RelatedId IN (:one.Id, :two.Id) AND Type = 'Role' ORDER BY DeveloperName];
try { delete owned; System.debug('2 deleted'); } catch (Exception e) { System.debug('2 ' + say(e)); }
try { insert new List<Group>{ new Group(Name = 'Sb Aon R1', Type = 'Role'), new Group(Name = 'Sb Aon R2', Type = 'Role') }; System.debug('3 inserted'); } catch (Exception e) { System.debug('3 ' + say(e)); }
Database.rollback(sp);
