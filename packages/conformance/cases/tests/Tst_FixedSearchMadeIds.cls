// Test.setFixedSearchResults with deserialized Ids: the record is found, and what the list holds afterwards.
@IsTest
private class Tst_FixedSearchMadeIds {
    static String search(List<Id> ids) {
        try {
            Test.setFixedSearchResults(ids);
            List<List<SObject>> found = [FIND 'nothing' IN ALL FIELDS RETURNING Account(Id, Name)];
            return 'found ' + found[0].size();
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    static String held(List<Id> ids) {
        try {
            return 'holds ' + String.valueOf(ids[0]).length();
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    static String withText(String text) {
        List<Id> ids = (List<Id>) JSON.deserialize('["' + text + '"]', List<Id>.class);
        return search(ids) + ' ' + held(ids);
    }

    @IsTest
    static void wholeId() {
        Account a = new Account(Name = 'Sb');
        insert a;
        System.assert(false, 'R: ' + withText(a.Id));
    }

    @IsTest
    static void withAHyphen() {
        System.assert(false, 'R: ' + withText('001-00000000001AAA'));
    }

    @IsTest
    static void ofNoRecord() {
        System.assert(false, 'R: ' + withText('abcdefghijklmnoAAA'));
    }

    @IsTest
    static void zeros() {
        System.assert(false, 'R: ' + withText('000000000000000AAA'));
    }

    @IsTest
    static void empty() {
        System.assert(false, 'R: ' + withText(''));
    }

    @IsTest
    static void ofAKnownObject() {
        System.assert(false, 'R: ' + withText('001AAAAA0000001'));
    }

    @IsTest
    static void ofAnUnknownObject() {
        System.assert(false, 'R: ' + withText('abcd0efghijklmnAAA'));
    }
}
