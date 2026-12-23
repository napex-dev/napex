@IsTest
private class Tst_StandardPricebook {
    // The standard price book in a test: its Id, and that an entry of it saves. (A test's query finds no Pricebook2 at all: the org-data of the conformance run holds the scratch org's row, which a test there does see, so the case does not count rows.)
    @IsTest
    static void standardPricebookId() {
        List<String> out = new List<String>();
        Id id1 = Test.getStandardPricebookId();
        Id id2 = Test.getStandardPricebookId();
        out.add('same ' + (id1 == id2));
        out.add('prefix ' + String.valueOf(id1).substring(0, 3));
        out.add('queried ' + [SELECT COUNT() FROM Pricebook2 WHERE Id = :id1]);
        Product2 p = new Product2(Name = 'sbp');
        insert p;
        PricebookEntry e = new PricebookEntry(Product2Id = p.Id, Pricebook2Id = id1, UnitPrice = 10, IsActive = true);
        insert e;
        out.add('entry ' + [SELECT COUNT() FROM PricebookEntry WHERE Pricebook2Id = :id1]);
        System.assert(false, String.join(out, '; '));
    }
}
