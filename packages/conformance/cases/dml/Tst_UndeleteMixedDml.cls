// The mixed DML check around undelete, with a UserRole as the setup object (an insert of Group is not checked: recorded as passing after DML on a custom object).
@IsTest
private class Tst_UndeleteMixedDml {
    private static UserRole role(String name) {
        return new UserRole(Name = name, DeveloperName = name);
    }

    @IsTest
    static void controlSetupAfterNonSetup() {
        insert new Sb_Parent__c(Name = 'P');
        insert role('Sb_MixA');
    }

    @IsTest
    static void setupAfterAnUndelete() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert p;
            delete p;
        }
        undelete p;
        insert role('Sb_MixB');
    }

    @IsTest
    static void undeleteAfterSetup() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert p;
            delete p;
        }
        insert role('Sb_MixC');
        undelete p;
    }

    @IsTest
    static void databaseUndeleteAfterSetup() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert p;
            delete p;
        }
        insert role('Sb_MixD');
        Database.UndeleteResult r = Database.undelete(p.Id, false);
        System.assert(r.isSuccess(), 'undelete result: ' + r.getErrors());
    }

    @IsTest
    static void undeleteThenRoleInsideRunAs() {
        Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert p;
            delete p;
        }
        undelete p;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert role('Sb_MixE');
        }
    }
}
