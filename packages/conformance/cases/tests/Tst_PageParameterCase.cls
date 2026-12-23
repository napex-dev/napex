@IsTest
private class Tst_PageParameterCase {
    static String shown(Map<String, String> params) {
        return params.get('id') + ' ' + params.get('Id') + ' ' + params.containsKey('ID') + ' ' + params.size() + ' ' + params.keySet();
    }

    @IsTest
    static void newReference() {
        PageReference ref = new PageReference('/apex/x');
        ref.getParameters().put('id', 'a');
        ref.getParameters().put('Clone', '1');
        System.assertEquals('', shown(ref.getParameters()));
    }

    @IsTest
    static void currentPage() {
        PageReference ref = new PageReference('/apex/x?Name=q');
        ref.getParameters().put('id', 'a');
        Test.setCurrentPage(ref);
        Map<String, String> params = ApexPages.currentPage().getParameters();
        params.put('ID', 'b');
        System.assertEquals('', shown(params) + ' ' + params.get('name'));
    }
}
