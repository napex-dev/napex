// A Minimum Access user with Sb_ObjOnly: Account read, nothing on Contact.
@IsTest
public class Tst_SvUndeleteReader {
    public static User reader() {
        User u;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
            u = new User(LastName = 'SvReader', Alias = 'sbsvr', Email = 'sbsvr@example.com', Username = 'sbsvr.access@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_ObjOnly'].Id);
        }
        return u;
    }
}
